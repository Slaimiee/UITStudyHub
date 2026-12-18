import { createClient } from "@supabase/supabase-js";
import { local, prepare, type Payload } from "./files";
import type { Resource } from "./resources";
import { parseLibrary, type Library } from "./study";

type Remote = { revision: number; data: Library | null };
export interface CloudClient {
  token(): string;
  signIn(
    email: string,
    password: string,
  ): Promise<{ id: string; fullName: string; email: string }>;
  logout(): Promise<void>;
  get(): Promise<Remote>;
  push(data: Library, expected: number): Promise<number>;
  pull(expected: number): Promise<{ data: Library; files: Payload[] }>;
}
const conflict =
  "Bản trên máy chủ đã thay đổi. Hãy kiểm tra lại trước khi đồng bộ.";
const invalid = "Dữ liệu không hợp lệ. Chưa thể đồng bộ.";
const expired = "Phiên không còn hiệu lực. Hãy đăng nhập lại.";
function base(raw: string) {
  try {
    const u = new URL(raw);
    if (
      (u.protocol === "https:" ||
        (u.protocol === "http:" &&
          ["localhost", "127.0.0.1", "[::1]"].includes(u.hostname))) &&
      !u.username &&
      !u.password &&
      !u.search &&
      !u.hash
    )
      return u.href.replace(/\/+$/, "");
  } catch {
    /* avoid exposing configuration values */
  }
  throw Error("Địa chỉ dịch vụ không hợp lệ.");
}
function checked(raw: unknown) {
  try {
    return parseLibrary(raw);
  } catch {
    throw Error(invalid);
  }
}
function files(data: Library | null) {
  return new Map(data?.docs.filter((d) => d.hash).map((d) => [d.hash, d]));
}
async function verify(d: Resource, blob: Blob) {
  try {
    if (blob.size === d.size) {
      const payload = await prepare(blob, d.name);
      if (payload.hash === d.hash && payload.type === d.type) return payload;
    }
  } catch {
    /* normalized below */
  }
  throw Error("Tệp không khớp dấu kiểm hoặc kích thước. Đã dừng đồng bộ.");
}
async function readJson(response: Response) {
  try {
    const value: unknown = await response.json();
    if (
      typeof value === "object" &&
      value !== null &&
      "revision" in value &&
      typeof value.revision === "number" &&
      Number.isSafeInteger(value.revision) &&
      value.revision >= 0
    )
      return {
        revision: value.revision,
        data: "data" in value ? value.data : undefined,
      };
  } catch {
    /* normalized below */
  }
  throw Error(invalid);
}

export function createCloudClient(
  supabaseUrl: string,
  anonKey: string,
  apiUrl: string,
): CloudClient {
  if (!/^sb_publishable_[A-Za-z0-9_-]+$/.test(anonKey))
    throw Error("Chỉ dùng khóa công khai Supabase.");
  const authUrl = base(supabaseUrl),
    api = base(apiUrl);
  const makeAuth = () =>
    createClient(authUrl, anonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    }).auth;
  let auth: ReturnType<typeof makeAuth> | undefined;
  let epoch = 0;
  let bearer = "";
  function connection() {
    const client = auth;
    const gen = epoch;
    function active() {
      if (!client || gen !== epoch) throw Error(expired);
    }
    async function request(path: string, body?: string | Blob) {
      active();
      const access = await client!
        .getSession()
        .then((r) => r.data.session?.access_token)
        .catch(() => undefined);
      active();
      if (!access) throw Error(expired);
      bearer = access;
      const headers = new Headers({ Authorization: "Bearer " + access });
      if (body !== undefined)
        headers.set(
          "Content-Type",
          typeof body === "string"
            ? "application/json"
            : "application/octet-stream",
        );
      const res = await fetch(api + path, {
        headers,
        method: body === undefined ? "GET" : "PUT",
        body,
        credentials: "omit",
        redirect: "error",
        cache: "no-store",
        referrerPolicy: "no-referrer",
      }).catch(() => {
        throw Error("Không kết nối được dịch vụ đồng bộ.");
      });
      active();
      if (res.status === 409) throw Error(conflict);
      if (res.status === 401 || res.status === 403) throw Error(expired);
      if (res.status === 429 || res.status === 413)
        throw Error("Đã đạt giới hạn dịch vụ hoặc dung lượng.");
      if (!res.ok) throw Error("Dịch vụ không thể hoàn tất yêu cầu đồng bộ.");
      return res;
    }
    async function state(expected?: number): Promise<Remote> {
      const raw = await readJson(await request("/state"));
      active();
      if (expected !== undefined && raw.revision !== expected)
        throw Error(conflict);
      if (!("data" in raw) || (raw.revision === 0) !== (raw.data === null))
        throw Error(invalid);
      return {
        revision: raw.revision,
        data: raw.data === null ? null : checked(raw.data),
      };
    }
    return { state, request, active };
  }
  return {
    token() {
      if (!auth || !bearer) throw Error(expired);
      return bearer;
    },
    async signIn(email, password) {
      const gen = ++epoch;
      bearer = "";
      auth = undefined;
      const client = makeAuth();
      const signed = await client
        .signInWithPassword({ email: email.trim(), password })
        .catch(() => null);
      if (!signed?.data.session || !signed.data.user || signed.error)
        throw Error("Không thể đăng nhập. Kiểm tra tài khoản và kết nối.");
      if (gen !== epoch) throw Error(expired);
      auth = client;
      bearer = signed.data.session.access_token;
      const meta = signed.data.user.user_metadata;
      const fullName = [meta?.full_name, meta?.name].find(
        (value) => typeof value === "string" && value.trim(),
      );
      return {
        id: signed.data.user.id,
        fullName: fullName?.trim() ?? "",
        email: signed.data.user.email ?? email.trim(),
      };
    },
    async logout() {
      epoch++;
      bearer = "";
      const client = auth;
      auth = undefined;
      if (client) {
        const result = await client
          .signOut({ scope: "local" })
          .catch(() => null);
        if (!result || result.error)
          throw Error(
            "Đã xóa phiên trên máy nhưng chưa xác nhận đăng xuất từ máy chủ.",
          );
      }
    },
    get: () => connection().state(),
    async push(input, expected) {
      const data = checked(input);
      const { state, request, active } = connection();
      const remote = files((await state(expected)).data);
      const uploads: Payload[] = [];
      for (const d of files(data).values()) {
        const blob = await local.read(d.hash).catch(() => {
          throw Error("Thiếu tệp gốc trên máy. Hãy kiểm tra bản sao.");
        });
        const f = await verify(d, blob);
        const prev = remote.get(f.hash);
        if (prev && (prev.size !== f.size || prev.type !== f.type))
          throw Error(invalid);
        if (!prev) uploads.push(f);
      }
      for (const f of uploads) await request("/files/" + f.hash, f.blob);
      const result = await readJson(
        await request("/state", JSON.stringify({ expected, data })),
      );
      active();
      if (result.revision !== expected + 1) throw Error(invalid);
      return result.revision;
    },
    async pull(expected) {
      const { state, request, active } = connection();
      const { data } = await state(expected);
      if (!data) throw Error("Chưa có bản sao trên máy chủ.");
      const payload: Payload[] = [];
      for (const d of files(data).values()) {
        const res = await request("/files/" + d.hash);
        const size = res.headers.get("content-length");
        if (size !== null && Number(size) !== d.size) throw Error(invalid);
        const blob = await res.blob().catch(() => {
          throw Error("Không đọc được tệp từ máy chủ.");
        });
        payload.push(await verify(d, blob));
      }
      active();
      return { data, files: payload };
    },
  };
}
