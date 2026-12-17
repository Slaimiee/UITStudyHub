import { GroupsPanel } from "./GroupsPanel";
import { useState } from "react";
import { createCloudClient, type CloudClient } from "./cloudClient";
import { type Library, parseLibrary } from "./study";
import type { Payload } from "./files";

const {
  VITE_SUPABASE_URL: url,
  VITE_SUPABASE_PUBLISHABLE_KEY: key,
  VITE_SYNC_URL: endpoint,
} = import.meta.env;
const ready =
  [url].every((v) => /^https:\/\/[a-z0-9.-]+$/i.test(v ?? "")) &&
  /^sb_publishable_[A-Za-z0-9_-]+$/.test(key ?? "");
const syncEnabled = /^https:\/\/[a-z0-9.-]+$/i.test(endpoint ?? "");
type State = Awaited<ReturnType<CloudClient["get"]>>;
function describe(d: Library) {
  return (
    d.courses.length +
    " môn · " +
    d.notes.length +
    " bài · " +
    d.docs.length +
    " tài liệu · " +
    d.runs.length +
    " lượt thi"
  );
}
async function fingerprint(d: Library) {
  const body = JSON.stringify(parseLibrary(d));
  return Array.from(
    new Uint8Array(
      await crypto.subtle.digest("SHA-256", new TextEncoder().encode(body)),
    ),
  ).join("-");
}
export function CloudPanel({
  data,
  disabled,
  replace,
}: {
  data: Library;
  disabled: boolean;
  replace: (next: Library, files: Payload[]) => Promise<void>;
}) {
  const [client] = useState(() =>
    ready
      ? createCloudClient(
          url,
          key,
          syncEnabled ? endpoint : "https://disabled.invalid",
        )
      : null,
  );
  const [account, user] = useState<{
    id: string;
    email: string;
    token: string;
  }>();
  const [remote, show] = useState<State>();
  const [busy, working] = useState(false);
  const [message, tell] = useState("");
  const [intent, ask] = useState<"push" | "pull">();
  const [base, stamp] = useState<{ revision: number; hash: string }>();
  if (!client)
    return (
      <section className="tile reader stack">
        <span className="cap">Lưu trữ · IndexedDB</span>
        <h2>Chỉ lưu trên trình duyệt này</h2>
        <p>
          Supabase và Cloudflare R2 chưa được cấu hình. Xuất bản sao kèm tệp bên
          dưới trước khi đổi máy hoặc xóa dữ liệu trang web.
        </p>
      </section>
    );
  async function act(f: () => Promise<void>) {
    if (busy) return;
    working(true);
    tell("");
    ask(undefined);
    try {
      await f();
    } catch {
      tell(
        "Không thể hoàn tất. Kiểm tra kết nối, thông tin đăng nhập và phiên bản mới nhất trước khi thử lại.",
      );
      show(undefined);
    } finally {
      working(false);
    }
  }
  function remember(id: string, revision: number, hash: string) {
    const next = { revision, hash };
    stamp(next);
    try {
      sessionStorage.setItem(endpoint + "/" + id, JSON.stringify(next));
    } catch {
      tell("Không lưu được mốc đồng bộ trên thiết bị.");
    }
  }
  async function sync() {
    if (!remote || !client || !account || !intent) return;
    if (intent === "push") {
      const revision = await client.push(data, remote.revision);
      show({ revision, data });
      tell("Đã lưu lên đám mây.");
      remember(account.id, revision, await fingerprint(data));
    } else {
      const copy = await client.pull(remote.revision);
      await replace(copy.data, copy.files);
      tell("Đã khôi phục kho trên máy.");
      remember(account.id, remote.revision, await fingerprint(copy.data));
    }
  }
  const stale = !!remote?.revision && remote.revision !== base?.revision;
  return (
    <section className="tile reader stack" aria-busy={busy}>
      <span className="cap">Supabase · Cloudflare R2</span>
      <h2>Đồng bộ cá nhân</h2>
      <p>
        Kho trên máy dùng chung cho trình duyệt này. Đăng xuất không xóa dữ
        liệu. Chỉ dùng trên thiết bị cá nhân. Rời màn hình này sẽ đóng phiên cục
        bộ.
      </p>
      {!account ? (
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            e.currentTarget.reset();
            void act(async () => {
              const a = await client.signIn(
                String(f.get("email")),
                String(f.get("password")),
              );
              user({ ...a, token: client.token() });
              stamp(undefined);
              try {
                stamp(
                  JSON.parse(
                    sessionStorage.getItem(endpoint + "/" + a.id) ?? "null",
                  ),
                );
              } catch {}
              if (syncEnabled)
                try {
                  show(await client.get());
                } catch {
                  tell(
                    "Kho cá nhân không khả dụng cho phiên này. Bạn vẫn có thể vào nhóm.",
                  );
                }
            });
          }}
        >
          <label>
            Email
            <input required type="email" name="email" autoComplete="username" />
          </label>
          <label>
            Mật khẩu
            <input
              required
              name="password"
              type="password"
              autoComplete="current-password"
            />
          </label>
          <button className="primary" disabled={busy}>
            Đăng nhập
          </button>
        </form>
      ) : (
        <>
          <div className="tools">
            <strong>{account.email}</strong>
            <button
              disabled={busy}
              onClick={() =>
                act(async () => {
                  try {
                    await client.logout();
                  } finally {
                    user(undefined);
                    show(undefined);
                    stamp(undefined);
                  }
                })
              }
            >
              Đăng xuất
            </button>
          </div>
          <p>Trên máy · {describe(data)}</p>
          <GroupsPanel key={account.id} data={data} token={account.token} />
          {syncEnabled ? (
            <button
              className="outline"
              disabled={busy}
              onClick={() => act(async () => show(await client.get()))}
            >
              Kiểm tra phiên bản
            </button>
          ) : (
            <p>Đồng bộ tệp riêng đang tắt.</p>
          )}
          {remote && (
            <>
              <p>
                Trực tuyến ·{" "}
                {remote.data
                  ? "v" + remote.revision + " · " + describe(remote.data)
                  : "Chưa có dữ liệu"}
              </p>
              {stale && (
                <p role="alert">
                  Bản trực tuyến chưa đồng bộ với máy này. Hãy xuất bản sao trên
                  máy trước khi tải về. Đã khóa gửi để tránh ghi đè.
                </p>
              )}
              <div className="tools">
                <button
                  disabled={busy || disabled || stale}
                  className="outline"
                  onClick={() => ask("push")}
                >
                  Gửi lên
                </button>
                <button
                  disabled={busy || disabled || !remote.data}
                  className="outline"
                  onClick={() => ask("pull")}
                >
                  Tải về
                </button>
              </div>
              {intent && (
                <div className="case stack">
                  <p>
                    {intent === "pull"
                      ? "Thay toàn bộ sổ trên máy bằng bản trực tuyến? Hãy xuất bản sao trước."
                      : "Gửi toàn bộ sổ cá nhân, liên kết và tệp đính kèm để thay bản trực tuyến?"}
                  </p>
                  <div className="tools">
                    <button onClick={() => ask(undefined)}>Hủy</button>
                    <button
                      disabled={busy || disabled}
                      className="primary"
                      onClick={() => act(sync)}
                    >
                      Xác nhận {intent === "pull" ? "tải về" : "gửi lên"}
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </>
      )}
      <p role="status">{busy ? "Đang xử lý…" : message}</p>
    </section>
  );
}
