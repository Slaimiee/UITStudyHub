import { hybridFetch } from "./hybrid";
import { bucketLimit, fileLimit, MiB } from "../src/resources";
import { maxBytes, parseLibrary, type Library } from "../src/study";
import { readState, saveState } from "./postgres";

// Narrow subset of the native R2 binding. The worker never exposes a bucket URL.
interface Bucket {
  head(key: string): Promise<{ size: number } | null>;
  get(
    key: string,
  ): Promise<{ body: ReadableStream<Uint8Array>; size: number } | null>;
  put(
    key: string,
    body: ArrayBuffer | string | ReadableStream<Uint8Array>,
    options: { onlyIf: Headers; sha256?: string },
  ): Promise<{ size: number } | null>;
  list(options: { prefix: string; cursor?: string }): Promise<{
    objects: { key: string; size: number }[];
    truncated: boolean;
    cursor?: string;
  }>;
  delete(key: string): Promise<void>;
}
export interface Env {
  BUCKET: Bucket;
  SUPABASE_URL: string;
  SUPABASE_PUBLISHABLE_KEY?: string;
  SUPABASE_SERVICE_ROLE_KEY: string;
  ALLOWED_USER_ID: string;
  APP_ORIGIN: string;
}
class Rejected extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}
function check(ok: unknown, status: number, message: string): asserts ok {
  if (!ok) throw new Rejected(status, message);
}
async function authenticate(req: Request, env: Env) {
  const authorization = req.headers.get("Authorization");
  check(
    authorization && /^Bearer [^\s,]+$/i.test(authorization),
    401,
    "Cần đăng nhập.",
  );
  const url = new URL("/auth/v1/user", env.SUPABASE_URL);
  check(
    url.protocol === "https:" &&
      env.SUPABASE_SERVICE_ROLE_KEY &&
      env.ALLOWED_USER_ID,
    503,
    "Chưa cấu hình đồng bộ.",
  );
  const response = await fetch(url, {
    // Workers supports manual redirects. Never forward credentials to another URL.
    redirect: "manual",
    headers: { authorization, apikey: env.SUPABASE_SERVICE_ROLE_KEY },
  });
  check(response.status < 500, 502, "Lỗi xác thực phía máy chủ.");
  check(response.ok, 401, "Phiên đăng nhập không hợp lệ.");
  const user: unknown = await response.json();
  check(
    user &&
      typeof user === "object" &&
      "id" in user &&
      user.id === env.ALLOWED_USER_ID,
    403,
    "Tài khoản không được cấp quyền.",
  );
  // Check the caller's current DB grant even for R2-only requests.
  // Authorization must carry the user JWT, not the service credential.
  const grant = await fetch(new URL("/rest/v1/rpc/studyhub_is_owner", url), {
    method: "POST",
    redirect: "manual",
    headers: {
      authorization,
      apikey: env.SUPABASE_SERVICE_ROLE_KEY,
      "Content-Type": "application/json",
    },
    body: "{}",
  });
  check(grant.ok, 502, "Không thể xác minh quyền truy cập.");
  check((await grant.json()) === true, 403, "Tài khoản không được cấp quyền.");
  return env.ALLOWED_USER_ID;
}

async function bounded(req: Request, limit: number) {
  check(req.body, 400, "Thiếu dữ liệu.");
  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > limit) {
      void reader.cancel();
      throw new Rejected(413, "Dữ liệu vượt giới hạn.");
    }
    chunks.push(value);
  }
  const result = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    result.set(chunk, offset);
    offset += chunk.length;
  }
  return result.buffer;
}
async function inventory(bucket: Bucket, prefix: string) {
  const sizes = new Map<string, number>();
  let cursor: string | undefined;
  do {
    const page = await bucket.list({ prefix, cursor });
    for (const item of page.objects) sizes.set(item.key, item.size);
    if (!page.truncated) break;
    check(page.cursor && page.cursor !== cursor, 502, "Không thể kiểm kê kho.");
    cursor = page.cursor;
  } while (cursor);
  return sizes;
}
const createOnly = () => ({ onlyIf: new Headers({ "If-None-Match": "*" }) });

async function upload(
  req: Request,
  bucket: Bucket,
  prefix: string,
  hash: string,
  folder = "",
) {
  const key = prefix + folder + hash;
  const raw = req.headers.get("content-length");
  const length = raw === null ? null : Number(raw);
  check(
    length === null ||
      (Number.isSafeInteger(length) && length > 0 && length <= fileLimit),
    413,
    "Dung lượng tệp không hợp lệ.",
  );
  check(
    req.body && !req.headers.has("content-encoding"),
    400,
    "Cần tệp nhị phân gốc.",
  );
  // Large request bodies are streamed as-is; the runtime supplies Content-Length.
  // R2 validates SHA-256 before committing the object, avoiding a second 64 MiB buffer.
  let body: ArrayBuffer | ReadableStream<Uint8Array> = req.body;
  if (length === null || length <= 8 * MiB) {
    body = await bounded(req, 8 * MiB);
    check(
      body.byteLength > 0 && (length === null || length === body.byteLength),
      422,
      "Kích thước không khớp.",
    );
    const bytes = new Uint8Array(await crypto.subtle.digest("SHA-256", body));
    check(
      Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("") ===
        hash,
      422,
      "SHA-256 không khớp.",
    );
  }
  const size = length ?? (body as ArrayBuffer).byteLength;
  const lock = prefix + ".upload-lock";
  // R2 conditional creation serializes quota checks across isolates. No unsafe
  // lease expiry: a stranded lock requires operator review after a hard crash.
  check(
    await bucket.put(lock, "", createOnly()),
    423,
    "Có phiên tải lên khác. Thử lại sau.",
  );
  try {
    const previous = await bucket.head(key);
    if (previous) {
      check(previous.size === size, 422, "Kích thước không khớp.");
      return { hash, size };
    }
    const sizes = await inventory(bucket, prefix);
    const used = Array.from(sizes.values()).reduce((a, b) => a + b, 0);
    check(used + size <= bucketLimit, 413, "Không đủ dung lượng trong kho.");
    let created;
    try {
      created = await bucket.put(key, body, { ...createOnly(), sha256: hash });
    } catch (error) {
      if (
        error instanceof Error &&
        /checksum|digest|sha-?256/i.test(error.message)
      )
        throw new Rejected(422, "SHA-256 không khớp.");
      throw error;
    }
    check(created, 409, "Tệp đã tồn tại.");
    check(created.size === size, 502, "Kích thước đã lưu không khớp.");
    return { hash, size };
  } finally {
    await bucket.delete(lock);
  }
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    if (new URL(req.url).pathname.startsWith("/hybrid/"))
      return hybridFetch(req, env, { authenticate, bounded, inventory, upload });
    const headers = new Headers({
      "Cache-Control": "private, no-store",
      Vary: "Origin",
      "X-Content-Type-Options": "nosniff",
    });
    const json = (value: unknown, status = 200) =>
      Response.json(value, { headers, status });
    try {
      check(
        env.APP_ORIGIN &&
          env.APP_ORIGIN !== "null" &&
          req.headers.get("Origin") === env.APP_ORIGIN,
        403,
        "Nguồn truy cập không hợp lệ.",
      );
      headers.set("Access-Control-Allow-Origin", env.APP_ORIGIN);
      const path = new URL(req.url).pathname;
      const hash = /^\/files\/([a-f0-9]{64})$/.exec(path)?.[1];
      check(path === "/state" || hash, 404, "Không tìm thấy đường dẫn.");
      if (req.method === "OPTIONS") {
        headers.set("Access-Control-Allow-Methods", "GET, PUT, OPTIONS");
        headers.set(
          "Access-Control-Allow-Headers",
          "Authorization, Content-Type",
        );
        return new Response(null, { headers, status: 204 });
      }
      check(
        req.method === "PUT" || req.method === "GET",
        405,
        "Phương thức không hỗ trợ.",
      );
      const user = await authenticate(req, env);
      const prefix = user + "/";
      if (hash) {
        if (req.method === "PUT")
          return json(await upload(req, env.BUCKET, prefix, hash));
        const item = await env.BUCKET.get(prefix + hash);
        check(item, 404, "Không tìm thấy tệp.");
        headers.set("Content-Type", "application/octet-stream");
        headers.set("Content-Length", String(item.size));
        headers.set("Content-Disposition", "attachment");
        return new Response(item.body, { headers });
      }
      if (req.method === "GET") return json(await readState(env, user));
      const bytes = await bounded(req, maxBytes + 1024);
      let expected: number, data: Library;
      try {
        const payload = JSON.parse(
          new TextDecoder("utf-8", { fatal: true }).decode(bytes),
        );
        expected = payload.expected;
        if (
          !Number.isSafeInteger(expected) ||
          expected < 0 ||
          expected >= Number.MAX_SAFE_INTEGER
        )
          throw Error();
        data = parseLibrary(payload.data);
      } catch {
        throw new Rejected(400, "Phiên bản hoặc dữ liệu không hợp lệ.");
      }
      const refs = data.docs.filter((d) => d.hash);
      if (refs.length) {
        const sizes = await inventory(env.BUCKET, prefix);
        check(
          refs.every((d) => sizes.get(prefix + d.hash) === d.size),
          422,
          "Thiếu tệp gốc hoặc sai kích thước.",
        );
      }
      const revision = await saveState(env, user, expected, data);
      return revision === null
        ? json({ error: "Phiên bản đã thay đổi." }, 409)
        : json({ revision });
    } catch (error) {
      if (error instanceof Rejected)
        return json({ error: error.message }, error.status);
      return json({ error: "Không thể truy cập kho đồng bộ." }, 502);
    }
  },
};
