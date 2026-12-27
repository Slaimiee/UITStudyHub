import type { Env } from "./worker";
import { bucketLimit } from "../src/resources";

const uuid = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i;
const digest = /^[a-f0-9]{64}$/;
type Services = {
  authenticate: (req: Request, env: Env) => Promise<string>;
  bounded: (req: Request, limit: number) => Promise<ArrayBuffer>;
  inventory: (
    bucket: Env["BUCKET"],
    prefix: string,
  ) => Promise<Map<string, number>>;
  upload: (
    req: Request,
    bucket: Env["BUCKET"],
    prefix: string,
    hash: string,
    folder?: string,
  ) => Promise<{ hash: string; size: number }>;
};

// authenticate() first validates the actual signed JWT via Supabase Auth and
// checks the current owner grant. Never trust a client-supplied session ID.
function sessionOf(req: Request) {
  try {
    const token = req.headers
      .get("authorization")!
      .split(/\s+/)[1]
      .split(".")[1];
    const claims = JSON.parse(
      atob(token.replaceAll("-", "+").replaceAll("_", "/")),
    );
    if (typeof claims.session_id === "string" && uuid.test(claims.session_id))
      return claims.session_id as string;
  } catch {
    /* reject malformed tokens */
  }
  return null;
}
export async function hybridFetch(
  req: Request,
  env: Env,
  services: Services,
): Promise<Response> {
  const origin = req.headers.get("origin");
  const headers = new Headers({
    "Cache-Control": "private, no-store",
    Vary: "Origin",
    "X-Content-Type-Options": "nosniff",
  });
  const json = (result: unknown, status = 200) =>
    Response.json(result, { status, headers });
  const fail = (status: number) => json({ error: "hybrid", status }, status);
  try {
    if (
      !origin ||
      origin === "null" ||
      ![
        env.APP_ORIGIN,
        "http://tauri.localhost",
        "https://tauri.localhost",
      ].includes(origin)
    )
      return fail(403);
    headers.set("Access-Control-Allow-Origin", origin);
    if (req.method === "OPTIONS") {
      headers.set("Access-Control-Allow-Methods", "GET, POST, PUT, OPTIONS");
      headers.set(
        "Access-Control-Allow-Headers",
        "Authorization, Content-Type, X-Study-Device",
      );
      return new Response(null, { status: 204, headers });
    }
    const path = new URL(req.url).pathname.slice("/hybrid/".length);
    if (path === "config" && req.method === "GET") {
      if (
        !/^https:\/\/[a-z0-9]{20}\.supabase\.co\/?$/.test(env.SUPABASE_URL) ||
        !/^sb_publishable_[A-Za-z0-9_-]+$/.test(
          env.SUPABASE_PUBLISHABLE_KEY ?? "",
        )
      )
        return fail(503);
      return json({ url: env.SUPABASE_URL, key: env.SUPABASE_PUBLISHABLE_KEY });
    }
    const user = await services.authenticate(req, env);
    const device = req.headers.get("X-Study-Device");
    const session = sessionOf(req);
    if (!device || !uuid.test(device) || !session) return fail(401);
    const root = user + "/";
    const folder = "hybrid/";
    const prefix = root + folder;
    const apiKey = env.SUPABASE_SERVICE_ROLE_KEY;
    async function rpc(action: string, payload: Record<string, unknown> = {}) {
      const response = await fetch(
        new URL("/rest/v1/rpc/studyhub_hybrid", env.SUPABASE_URL),
        {
          method: "POST",
          redirect: "manual",
          headers: {
            apikey: apiKey,
            Authorization: "Bearer " + apiKey,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            p_owner: user,
            p_device: device,
            p_session: session,
            p_action: action,
            p_payload: payload,
          }),
        },
      );
      if (!response.ok)
        throw {
          status:
            response.status === 403 || response.status === 401 ? 403 : 502,
        };
      return (await response.json()) as Record<string, unknown>;
    }
    const hash = /^objects\/([0-9a-f]{64})$/.exec(path)?.[1];
    if (hash) {
      if ((await rpc("authorize")).ok !== true) return fail(403);
      if (req.method === "PUT")
        return json(await services.upload(req, env.BUCKET, root, hash, folder));
      if (req.method !== "GET") return fail(405);
      const item = await env.BUCKET.get(prefix + hash);
      if (!item) return fail(404);
      headers.set("Content-Type", "application/octet-stream");
      headers.set("Content-Length", String(item.size));
      headers.set("Content-Disposition", "attachment");
      return new Response(item.body, { headers });
    }
    if (!["status", "enroll", "publish", "revoke"].includes(path))
      return fail(404);
    if (req.method !== "POST") return fail(405);
    let args: Record<string, unknown>;
    try {
      args = JSON.parse(
        new TextDecoder().decode(await services.bounded(req, 2048)),
      );
    } catch {
      return fail(400);
    }
    if (!args || typeof args !== "object" || Array.isArray(args))
      return fail(400);
    if (
      path === "enroll" &&
      (typeof args.label !== "string" ||
        !args.label.trim() ||
        args.label.length > 80)
    )
      return fail(400);
    if (
      path === "revoke" &&
      (typeof args.device !== "string" ||
        !uuid.test(args.device) ||
        args.device === device)
    )
      return fail(400);
    if (path === "publish") {
      if (
        typeof args.digest !== "string" ||
        !digest.test(args.digest) ||
        typeof args.expected !== "number" ||
        !Number.isSafeInteger(args.expected) ||
        args.expected < 0
      )
        return fail(400);
      if ((await rpc("authorize")).ok !== true) return fail(403);
      if (!(await env.BUCKET.head(prefix + args.digest))) return fail(422);
    }
    if (
      (path === "revoke" || path === "status") &&
      (await rpc("authorize")).ok !== true
    )
      return fail(403);
    // Finish fallible R2 reads before committing a device or revision change.
    const inventory = await services.inventory(env.BUCKET, root);
    let used = 0,
      hybrid = 0;
    for (const [key, size] of inventory) {
      used += size;
      if (key.startsWith(prefix)) hybrid += size;
    }
    const state = await rpc(path, args);
    if (state.conflict) return fail(409);
    if (state.owner !== user) return fail(403);
    return json({ ...state, used, hybrid, limit: bucketLimit });
  } catch (e) {
    const status =
      typeof e === "object" && e && "status" in e ? e.status : null;
    return fail(
      typeof status === "number" && status >= 400 && status <= 599
        ? status
        : 502,
    );
  }
}
