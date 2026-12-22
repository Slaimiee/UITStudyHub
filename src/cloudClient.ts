import { createClient, type Session } from "@supabase/supabase-js";
import { local, prepare, type Payload } from "./files";
import type { Resource } from "./resources";
import { parseLibrary, type Library } from "./study";

type Remote = { revision: number; data: Library | null };
export type Identity = {
  id: string;
  fullName: string;
  email: string;
  avatar: string;
  google: boolean;
  verified: boolean;
  emailLogin: boolean;
};
export interface CloudClient {
  rename(name: string): Promise<string>;
  linkVerified(): boolean;
  recover(email: string): Promise<void>;
  isRecovery(): boolean;
  watchSession(listener: (token: string | null) => void): () => void;
  sendCode(): Promise<void>;
  password(next: string, nonce: string, current?: string): Promise<void>;
  google(): Promise<void>;
  resume(
    code: string | null,
  ): Promise<Awaited<ReturnType<CloudClient["signIn"]>> | null>;
  token(): string;
  signIn(email: string, password: string): Promise<Identity>;
  logout(): Promise<void>;
  get(): Promise<Remote>;
  push(data: Library, expected: number): Promise<number>;
  pull(expected: number): Promise<{ data: Library; files: Payload[] }>;
}
export const conflict =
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
  const storageKey = "uit-auth-" + new URL(authUrl).hostname;
  const makeAuth = () =>
    createClient(authUrl, anonKey, {
      auth: {
        flowType: "pkce",
        storageKey,
        storage:
          typeof window === "undefined" ? undefined : window.sessionStorage,
        persistSession: typeof window !== "undefined",
        autoRefreshToken: typeof window !== "undefined",
        detectSessionInUrl: false,
      },
    }).auth;
  let auth: ReturnType<typeof makeAuth> | undefined;
  let identity: { id: string; email: string } | undefined;
  let challenge: { id: string; email: string; gen: number } | undefined;
  // Share only the one-time PKCE verifier across tabs. Session tokens stay in the tab.
  const linkKey = storageKey + "-email";
  const verifier = linkKey + "-code-verifier";
  const makeLinkAuth = () =>
    createClient(authUrl, anonKey, {
      auth: {
        flowType: "pkce",
        storageKey: linkKey,
        persistSession: true,
        autoRefreshToken: false,
        detectSessionInUrl: false,
        storage: {
          getItem: (k) => (k === verifier ? localStorage.getItem(k) : null),
          setItem: (k, v) => {
            if (k === verifier) localStorage.setItem(k, v);
          },
          removeItem: (k) => {
            if (k === verifier) localStorage.removeItem(k);
          },
        },
      },
    }).auth;
  function clearLink() {
    if (typeof window !== "undefined") {
      localStorage.removeItem(linkKey);
      localStorage.removeItem(verifier);
    }
  }
  let verifiedUntil = 0;
  let recovery = false;
  let epoch = 0;
  let bearer = "";
  function getAuth() {
    return (auth ??= makeAuth());
  }
  function accept(session: Session, gen: number) {
    if (gen !== epoch) throw Error(expired);

    recovery = false;
    bearer = session.access_token;
    identity = { id: session.user.id, email: session.user.email ?? "" };
    challenge = undefined;
    const meta = session.user.user_metadata;
    const providers: (string | undefined)[] = session.user.app_metadata
      ?.providers ?? [session.user.app_metadata?.provider];
    const google = providers.includes("google");
    const googleIdentity = session.user.identities?.find(
      (i) => i.provider === "google",
    )?.identity_data;
    const photo = [
      meta?.avatar_url,
      meta?.picture,
      googleIdentity?.avatar_url,
      googleIdentity?.picture,
    ].find(
      (url) =>
        typeof url === "string" &&
        /^https:\/\/lh[0-9]+\.googleusercontent\.com\//i.test(url),
    );
    const fullName = [meta?.study_name, meta?.full_name, meta?.name].find(
      (value) => typeof value === "string" && value.trim(),
    );
    return {
      id: session.user.id,
      google,
      emailLogin: providers.includes("email"),
      verified: !!session.user.email_confirmed_at,
      avatar: photo ?? "",
      fullName: fullName?.trim() ?? "",
      email: session.user.email ?? "",
    };
  }
  function connection() {
    const client = auth;
    const gen = epoch;
    function active() {
      if (!client || !bearer || gen !== epoch) throw Error(expired);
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
    async rename(name) {
      if (!auth || !bearer) throw Error(expired);
      const value = name.trim();
      if (!value || value.length > 100) throw Error(invalid);
      const { error } = await auth.updateUser({
        data: { study_name: value, full_name: value },
      });
      if (error) throw error;
      return value;
    },
    watchSession(listener) {
      const {
        data: { subscription },
      } = getAuth().onAuthStateChange((event, session) => {
        if (!identity) return;
        if (
          event === "SIGNED_OUT" ||
          (event === "TOKEN_REFRESHED" && session?.user.id !== identity.id)
        ) {
          epoch++;
          bearer = "";
          identity = undefined;
          challenge = undefined;
          verifiedUntil = 0;
          recovery = false;
          listener(null);
        } else if (event === "TOKEN_REFRESHED" && session) {
          bearer = session.access_token;
          listener(bearer);
        }
      });
      return () => subscription.unsubscribe();
    },
    isRecovery() {
      return recovery && verifiedUntil > Date.now();
    },
    async recover(email) {
      const address = email.trim().toLowerCase();
      if (!address || bearer) throw Error(invalid);
      clearLink();
      const { error } = await makeLinkAuth().resetPasswordForEmail(address, {
        redirectTo: window.location.origin + "/",
      });
      if (error) throw error;
      const hash = await crypto.subtle.digest(
        "SHA-256",
        new TextEncoder().encode(address),
      );
      localStorage.setItem(
        linkKey,
        JSON.stringify({
          emailHash: Array.from(new Uint8Array(hash)).join("-"),
          until: Date.now() + 900000,
        }),
      );
    },
    linkVerified() {
      return verifiedUntil > Date.now();
    },
    async sendCode() {
      if (!auth || !bearer || !identity?.email) throw Error(expired);
      const req = { ...identity, gen: epoch };
      challenge = undefined;
      verifiedUntil = 0;
      clearLink();
      const { error } = await makeLinkAuth().signInWithOtp({
        email: req.email,
        options: {
          shouldCreateUser: false,
          ...(typeof window === "undefined"
            ? {}
            : { emailRedirectTo: location.origin + "/" }),
        },
      });
      if (error) throw error;
      if (req.gen !== epoch) throw Error(expired);
      if (typeof window !== "undefined")
        localStorage.setItem(
          linkKey,
          JSON.stringify({ id: req.id, until: Date.now() + 900000 }),
        );
      challenge = req;
    },
    async password(next, nonce, current) {
      if (verifiedUntil > Date.now() && auth && bearer && identity && !nonce) {
        if (next.length < 8) throw Error(invalid);
        const id = identity.id;
        const result = await auth.updateUser({
          password: next,
          ...(current ? { current_password: current } : {}),
        });
        if (result.error) throw result.error;
        if (result.data.user?.id !== id || identity?.id !== id)
          throw Error(expired);
        verifiedUntil = 0;
        return;
      }
      const req = challenge;
      if (!auth || !bearer || !req || req.gen !== epoch) throw Error(expired);
      const token = nonce.trim();
      if (!/^\d{6,10}$/.test(token) || next.length < 8) throw Error(invalid);
      // Isolate the OTP session so an unexpected identity cannot replace the active user.
      const proof = createClient(authUrl, anonKey, {
        auth: {
          storageKey: storageKey + "-proof",
          persistSession: false,
          autoRefreshToken: false,
          detectSessionInUrl: false,
        },
      }).auth;
      const { data, error } = await proof.verifyOtp({
        email: req.email,
        token,
        type: "email",
      });
      if (
        error ||
        !data.session ||
        data.session.user.id !== req.id ||
        data.user?.id !== req.id ||
        req.gen !== epoch ||
        challenge !== req
      )
        throw Error(invalid);
      challenge = undefined;
      clearLink();
      const updated = await proof.updateUser({
        password: next,
        ...(current ? { current_password: current } : {}),
      });
      if (updated.error) throw updated.error;
      if (updated.data.user?.id !== req.id || req.gen !== epoch)
        throw Error(expired);
      const restored = await auth.setSession({
        access_token: data.session.access_token,
        refresh_token: data.session.refresh_token,
      });
      if (restored.error || !restored.data.session) throw Error(expired);
      accept(restored.data.session, req.gen);
    },
    async google() {
      clearLink();
      const { error } = await getAuth().signInWithOAuth({
        provider: "google",
        options: { redirectTo: window.location.origin + "/" },
      });
      if (error) throw error;
    },
    async resume(code) {
      const gen = ++epoch;
      const client = getAuth();
      verifiedUntil = 0;
      if (
        code &&
        typeof window !== "undefined" &&
        localStorage.getItem(linkKey)
      ) {
        const pending = JSON.parse(localStorage.getItem(linkKey)!);
        if (
          (!pending.id && !pending.emailHash) ||
          !(pending.until > Date.now())
        ) {
          clearLink();
          throw Error(expired);
        }
        const verified = await makeLinkAuth().exchangeCodeForSession(code);
        clearLink();
        const session = verified.data.session;
        const reset = !!pending.emailHash;
        if (reset) {
          if (
            !session?.user.email ||
            !("redirectType" in verified.data) ||
            verified.data.redirectType !== "recovery"
          )
            throw Error(invalid);
          const hash = await crypto.subtle.digest(
            "SHA-256",
            new TextEncoder().encode(session.user.email.trim().toLowerCase()),
          );
          if (Array.from(new Uint8Array(hash)).join("-") !== pending.emailHash)
            throw Error(invalid);
          pending.id = session.user.id;
        }
        if (
          verified.error ||
          !session ||
          session.user.id !== pending.id ||
          epoch !== gen
        )
          throw Error(invalid);
        const stored = await client.setSession({
          access_token: session.access_token,
          refresh_token: session.refresh_token,
        });
        if (
          stored.error ||
          !stored.data.session ||
          stored.data.session.user.id !== pending.id
        )
          throw Error(expired);
        const profile = accept(stored.data.session, gen);
        recovery = reset;
        verifiedUntil = Date.now() + 300000;
        return profile;
      }
      const result = code
        ? await client.exchangeCodeForSession(code)
        : await client.getSession();
      if (result.error) throw result.error;
      return result.data.session ? accept(result.data.session, gen) : null;
    },
    async signIn(email, password) {
      const gen = ++epoch;
      bearer = "";
      const client = getAuth();
      const signed = await client
        .signInWithPassword({ email: email.trim(), password })
        .catch(() => null);
      if (!signed?.data.session || !signed.data.user || signed.error)
        throw Error("Không thể đăng nhập. Kiểm tra tài khoản và kết nối.");
      return accept({ ...signed.data.session, user: signed.data.user }, gen);
    },
    async logout() {
      verifiedUntil = 0;
      try {
        clearLink();
      } catch {}
      identity = undefined;
      challenge = undefined;
      epoch++;
      bearer = "";
      const client = auth;
      if (client) {
        const result = await client
          .signOut({ scope: "local" })
          .catch(() => null);
        if (typeof window !== "undefined")
          window.sessionStorage.removeItem(storageKey);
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
