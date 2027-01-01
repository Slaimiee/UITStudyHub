import { z } from "zod";
import { syncEndpoint } from "../syncEndpoint";
import { digest } from "../resources";

export const endpoint =
  import.meta.env.MODE === "desktop"
    ? "https://uitstudyhub-sync.mastergalaxy312.workers.dev"
    : syncEndpoint;
const statusSchema = z.object({
  owner: z.uuid(),
  revision: z.int().nonnegative(),
  digest: digest.nullable(),
  used: z.int().nonnegative(),
  hybrid: z.int().nonnegative(),
  limit: z.int().positive(),
  devices: z.array(
    z.object({
      id: z.uuid(),
      label: z.string().max(80),
      lastSeen: z.string(),
      revoked: z.boolean(),
    }),
  ),
  history: z.array(
    z.object({
      revision: z.int().positive(),
      digest,
      created: z.string(),
      device: z.uuid(),
    }),
  ),
});
export type Status = z.infer<typeof statusSchema>;
export interface Remote {
  read: (hash: string) => Promise<Blob>;
  write: (hash: string, blob: Blob) => Promise<void>;
  publish: (expected: number, digest: string) => Promise<Status>;
  status: () => Promise<Status>;
}
const failure = (status: number) => {
  switch (status) {
    case 401:
    case 403:
      return Error(
        "Phiên chưa được cấp quyền hoặc đã bị thu hồi. Hãy kiểm tra thiết bị và tài khoản.",
      );
    case 409:
      return Error(
        "Máy khác vừa lưu phiên bản mới. So sánh lại trước khi tiếp tục.",
      );
    case 413:
      return Error("Vượt hạn mức lưu trữ. Các bản cũ vẫn còn nguyên.");
    case 423:
      return Error("Đang có thiết bị tải lên. Hãy thử lại sau.");
    default:
      return Error(
        "Không thể truy cập dịch vụ Hybrid. Kiểm tra cấu hình và mạng. Bạn vẫn có thể học trên máy.",
      );
  }
};
export function remoteFor(
  client: { token(): string | Promise<string> },
  owner: string,
  device: string,
  url = endpoint,
) {
  if (!url || !/^https:\/\/[a-z0-9.-]+$/i.test(url))
    throw Error("Chưa cấu hình máy chủ Hybrid.");
  // Object keys are hashes of immutable ciphertext. A lost PUT response can
  // be retried with exactly the same bytes. Publishing a revision cannot.
  async function request<T>(
    route: string,
    method: "GET" | "PUT" | "POST",
    body: Blob | string | undefined,
    consume: (response: Response) => Promise<T>,
  ): Promise<T> {
    const retries = method === "POST" ? 0 : 2;
    for (let attempt = 0; ; attempt++) {
      if (attempt)
        await new Promise((resolve) => setTimeout(resolve, 300 * attempt ** 2));
      const token = await client.token();
      let response: Response | undefined;
      try {
        response = await fetch(url + "/hybrid/" + route, {
          method,
          body,
          signal: AbortSignal.timeout(90000),
          redirect: "error",
          credentials: "omit",
          cache: "no-store",
          headers: {
            Authorization: "Bearer " + token,
            "X-Study-Device": device,
            "Content-Type":
              typeof body === "string"
                ? "application/json"
                : "application/octet-stream",
          },
        });
        if (response.ok) return await consume(response);
      } catch (error) {
        if (
          attempt >= retries ||
          !(
            error instanceof TypeError ||
            (error instanceof Error && error.name === "TimeoutError")
          )
        )
          throw error;
        continue;
      }
      if (
        attempt >= retries ||
        ![408, 502, 503, 504].includes(response.status) ||
        response.headers.has("Retry-After")
      )
        throw failure(response.status);
      await response.body?.cancel().catch(() => {});
    }
  }
  async function action(name: string, payload: object = {}) {
    const r = await request(
      name,
      "POST",
      JSON.stringify(payload),
      async (response) => response,
    );
    const result = statusSchema.parse(await r.json());
    if (
      result.owner !== owner ||
      !result.devices.some((d) => d.id === device && !d.revoked)
    )
      throw failure(403);
    return result;
  }
  return {
    status: () => action("status"),
    enroll: (label: string) => action("enroll", { label }),
    revoke: (device: string) => action("revoke", { device }),
    publish: (expected: number, digest: string) =>
      action("publish", { expected, digest }),
    read: async (hash: string) =>
      request("objects/" + digest.parse(hash), "GET", undefined, (response) =>
        response.blob(),
      ),
    write: async (hash: string, body: Blob) => {
      await request(
        "objects/" + digest.parse(hash),
        "PUT",
        body,
        async () => undefined,
      );
    },
  };
}
export async function desktopLogin(email: string, password: string) {
  if (import.meta.env.MODE !== "desktop") throw failure(403);
  const r = await fetch(endpoint + "/hybrid/config", {
    redirect: "error",
    credentials: "omit",
    cache: "no-store",
    signal: AbortSignal.timeout(12000),
  });
  if (!r.ok) throw failure(r.status);
  const cfg = z
    .object({
      url: z.string().regex(/^https:\/\/[a-z0-9]{20}\.supabase\.co\/?$/),
      key: z
        .string()
        .min(25)
        .max(256)
        .regex(/^[A-Za-z0-9_-]+$/),
    })
    .parse(await r.json());
  // The Worker validates the publishable key. Desktop CSP pins the Auth origin.
  const { AuthClient } = await import("@supabase/auth-js");
  const auth = new AuthClient({
    url: new URL("/auth/v1", cfg.url).href,
    headers: { apikey: cfg.key, Authorization: "Bearer " + cfg.key },
    persistSession: false,
    autoRefreshToken: false,
    detectSessionInUrl: false,
  });
  try {
    const { data, error } = await auth.signInWithPassword({ email, password });
    if (error || !data.session || !data.user.email) throw failure(403);
    const owner = data.user.id;
    let closed = false;
    return {
      account: { id: data.user.id, email: data.user.email },
      client: {
        async token() {
          if (closed) throw failure(401);
          const { data, error } = await auth.getSession();
          if (
            closed ||
            error ||
            !data.session ||
            data.session.user.id !== owner
          )
            throw failure(401);
          return data.session.access_token;
        },
        logout: async () => {
          closed = true;
          await auth.signOut({ scope: "local" });
        },
      },
    };
  } catch {
    await auth.signOut({ scope: "local" }).catch(() => {});
    throw Error("Không đăng nhập được. Kiểm tra email, mật khẩu và kết nối.");
  }
}
