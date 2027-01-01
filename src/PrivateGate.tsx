import { useEffect, useRef, useState, type ReactNode } from "react";
import { AuthPanel } from "./AuthPanel";
import {
  createCloudClient,
  type CloudClient,
  type Identity,
} from "./cloudClient";
import { selectOfflineOwner } from "./storage";
import { syncEndpoint as endpoint } from "./syncEndpoint";

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
selectOfflineOwner(null);
export type PrivateSession = {
  account: Identity;
  client: CloudClient;
  lock: () => void;
};

async function checkOwner(id: string, token: string) {
  const headers = { apikey: key, Authorization: "Bearer " + token };
  async function read(path: string, method: string) {
    const response = await fetch(url + path, {
      headers:
        method === "POST"
          ? { ...headers, "Content-Type": "application/json" }
          : headers,
      body: method === "POST" ? "{}" : undefined,
      method,
      cache: "no-store",
      redirect: "error",
      credentials: "omit",
      signal: AbortSignal.timeout(12000),
    });
    if (!response.ok) throw Error();
    return response.json();
  }
  const user = await read("/auth/v1/user", "GET");
  if (
    user.id !== id ||
    !user.email_confirmed_at ||
    (await read("/rest/v1/rpc/studyhub_is_owner", "POST")) !== true
  )
    throw Error();
  const exp =
    JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")))
      .exp * 1000;
  if (!Number.isSafeInteger(exp) || exp <= Date.now()) throw Error();
  return exp;
}

export function PrivateGate({
  children,
}: {
  children: (session: PrivateSession) => ReactNode;
}) {
  const [client] = useState(() =>
    /^https:\/\/[a-z0-9.-]+$/i.test(url) && key?.startsWith("sb_publishable_")
      ? createCloudClient(url, key, endpoint || "https://disabled.invalid")
      : null,
  );
  const [session, set] = useState<PrivateSession>();
  const [message, tell] = useState("");
  const [busy, work] = useState(true);
  const generation = useRef(0);
  const timer = useRef<number>(0);
  function lock() {
    generation.current++;
    clearTimeout(timer.current);
    selectOfflineOwner(null);
    set(undefined);
    work(false);
  }
  async function verify(account: Identity) {
    if (!client) return;
    const gen = ++generation.current;
    try {
      const token = client.token();
      const expiry = await checkOwner(account.id, token);
      if (gen !== generation.current) return;
      if (token !== client.token()) throw Error();
      clearTimeout(timer.current);
      timer.current = window.setTimeout(
        lock,
        Math.min(expiry - Date.now(), 2147483647),
      );
      selectOfflineOwner(account.id);
      set({ client, account, lock });
    } catch {
      if (gen !== generation.current) return;
      lock();
      tell(
        "Không xác minh được quyền chủ sổ. Hãy kiểm tra kết nối và tài khoản.",
      );
      await client.logout().catch(() => {});
    }
  }
  async function run(task: () => Promise<void>) {
    work(true);
    tell("");
    try {
      await task();
    } catch {
      tell(
        "Không thể đăng nhập. Kiểm tra kết nối hoặc thử lại với tài khoản chủ sổ.",
      );
    } finally {
      work(false);
    }
  }
  useEffect(() => {
    if (!client) return;
    const query = new URLSearchParams(location.search);
    const code = query.get("code");
    const failed = query.has("error") || location.hash.startsWith("#error=");
    if (code || failed) history.replaceState(null, "", location.pathname);
    void run(async () => {
      const previous = sessionStorage.getItem("uit-course-return");
      sessionStorage.removeItem("uit-course-return");
      if (failed) throw Error();
      const account = await client.resume(code);
      if (account) {
        if (code && !client.isRecovery() && previous?.startsWith("#course="))
          history.replaceState(null, "", location.pathname + previous);
        await verify(account);
      }
    });
  }, [client]);
  useEffect(() => {
    if (!session) return;
    const refresh = () => void verify(session.account);
    const stop = session.client.watchSession((token) =>
      token ? refresh() : lock(),
    );
    window.addEventListener("online", refresh);
    return () => {
      stop();
      window.removeEventListener("online", refresh);
    };
  }, [session]);
  if (session) return children(session);
  let theme = "";
  try {
    if (localStorage.getItem("uit-theme") === "night") theme = " night";
  } catch {}
  return (
    <main className={"hub privateGate" + theme}>
      {client ? (
        <AuthPanel
          privateMode
          busy={busy}
          message={message}
          clear={() => tell("")}
          onOffline={() => {}}
          google={() =>
            void run(async () => {
              if (location.hash.startsWith("#course="))
                sessionStorage.setItem("uit-course-return", location.hash);
              await client.google();
            })
          }
          signIn={(email, password) =>
            void run(async () => verify(await client.signIn(email, password)))
          }
          recover={(email) =>
            void run(async () => {
              await client.recover(email);
              tell("Nếu tài khoản hợp lệ, hãy kiểm tra email khôi phục.");
            })
          }
        />
      ) : (
        <p role="alert">Sổ đang khóa. Chưa cấu hình kết nối đăng nhập.</p>
      )}
    </main>
  );
}
