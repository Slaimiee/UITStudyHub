import { Profile } from "./Profile";
import { syncEndpoint as endpoint } from "./syncEndpoint";
import type { PrivateSession } from "./PrivateGate";
import { readLegacyBackup } from "./storage";
import { saveFile } from "./files";
import { verifiedPurge } from "./verifiedPurge";
import { wouldEraseRemote } from "./syncGuard";
import type { Identity } from "./cloudClient";
import { GroupsPanel } from "./GroupsPanel";
import { AuthPanel } from "./AuthPanel";
import { useEffect, useRef, useState } from "react";
import { conflict, createCloudClient, type CloudClient } from "./cloudClient";
import { type Library, parseLibrary } from "./study";
import { bucketLimit } from "./resources";
import { formatBytes, local, type Payload } from "./files";

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
const ready =
  [url].every((v) => /^https:\/\/[a-z0-9.-]+$/i.test(v ?? "")) &&
  /^sb_publishable_[A-Za-z0-9_-]+$/.test(key ?? "");
const syncEnabled = Boolean(endpoint);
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
function StorageUsage() {
  const [used, setUsed] = useState<number | null>();
  useEffect(() => {
    let active = true;
    local
      .list()
      .then((files) => {
        if (active) setUsed(files.reduce((sum, file) => sum + file.size, 0));
      })
      .catch(() => {
        if (active) setUsed(null);
      });
    return () => {
      active = false;
    };
  }, []);
  return (
    <div className="profileUsage">
      <strong>Dung lượng tệp trên trình duyệt này</strong>
      {typeof used === "number" ? (
        <>
          <span>
            {formatBytes(used)} / {formatBytes(bucketLimit)}
          </span>
          <progress
            aria-label="Dung lượng tệp đã dùng"
            value={used}
            max={bucketLimit}
          />
        </>
      ) : (
        <span>
          {used === null ? "Không đọc được dung lượng" : "Đang tính…"}
        </span>
      )}
    </div>
  );
}
export function CloudPanel({
  session,
  view,
  onAvatar,
  openAccount,
  openGroups,
  data,
  disabled,
  replace,
  onOffline,
}: {
  session?: PrivateSession;
  view: string;
  onAvatar: (avatar: { url: string; letter: string }) => void;
  openAccount: () => void;
  openGroups: () => void;
  data: Library;
  disabled: boolean;
  replace: (next: Library, files: Payload[]) => Promise<void>;
  onOffline: () => void;
}) {
  const [client] = useState(() =>
    session
      ? session.client
      : ready
        ? createCloudClient(
            url,
            key,
            syncEnabled ? endpoint : "https://disabled.invalid",
          )
        : null,
  );
  const [account, user] = useState<Identity & { token: string }>();
  useEffect(() => {
    onAvatar({
      url: account?.avatar ?? "",
      letter: account
        ? Array.from(account.fullName || account.email || "U")[0].toUpperCase()
        : "",
    });
  }, [account, onAvatar]);
  const [remote, show] = useState<State>();
  const [busy, working] = useState(false);
  const [message, tell] = useState("");
  const [intent, ask] = useState<"push" | "pull" | "purge">();
  const [base, stamp] = useState<{ revision: number; hash: string }>();
  async function act(f: () => Promise<void>) {
    if (busy) return;
    working(true);
    tell("");
    ask(undefined);
    try {
      await f();
    } catch (error) {
      tell(
        error instanceof Error && error.message === conflict
          ? "Bản trực tuyến đã thay đổi. Sổ trên máy vẫn được giữ nguyên. Chọn Kiểm tra phiên bản và xuất bản sao trước khi tải về."
          : "Không thể hoàn tất. Kiểm tra kết nối, thông tin đăng nhập và phiên bản mới nhất trước khi thử lại.",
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
    if (intent === "purge") {
      if (!session || disabled || !remote.data) return;
      const modal = document.createElement("dialog");
      modal.textContent = "Đang đối chiếu sổ và từng tệp với bản trực tuyến…";
      modal.oncancel = (e) => e.preventDefault();
      document.body.append(modal);
      try {
        modal.showModal();
        // A purged device must pull again before its next push.
        sessionStorage.removeItem(endpoint + "/" + account.id);
        stamp(undefined);
        await verifiedPurge(account.id, data, client, remote.revision);
        location.reload();
      } catch {
        tell(
          "Chưa dọn bản ngoại tuyến. Hãy kiểm tra kết nối và đồng bộ đầy đủ sổ cùng các tệp trước.",
        );
      } finally {
        modal.remove();
      }
      return;
    }
    if (intent === "push") {
      if (stale || unsafePush) return;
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
  async function enter(
    a: Awaited<ReturnType<CloudClient["signIn"]>>,
    client: CloudClient,
  ) {
    let avatar = a.avatar;
    try {
      const custom = localStorage.getItem("uit-avatar:" + a.id);
      if (custom?.startsWith("data:image/jpeg;base64,")) avatar = custom;
    } catch {}
    user({ ...a, avatar, token: client.token() });
    stamp(undefined);
    try {
      stamp(
        JSON.parse(sessionStorage.getItem(endpoint + "/" + a.id) ?? "null"),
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
  }
  useEffect(
    () =>
      client?.watchSession((token) => {
        if (token) {
          user((prev) => (prev ? { ...prev, token } : prev));
          return;
        }
        user(undefined);
        show(undefined);
        stamp(undefined);
        ask(undefined);
        tell("Phiên đã hết hạn. Vui lòng đăng nhập lại.");
      }),
    [client],
  );
  const started = useRef(false);
  useEffect(() => {
    if (started.current || !client) return;
    started.current = true;
    if (session) {
      void act(() => enter(session.account, session.client));
      return;
    }
    const query = new URLSearchParams(location.search);
    const code = query.get("code");
    const failed = query.has("error") || location.hash.startsWith("#error=");
    if (code || failed) history.replaceState(null, "", location.pathname);
    void act(async () => {
      if (failed) {
        tell(
          "Đăng nhập Google đã bị hủy hoặc không thành công. Bạn có thể thử lại.",
        );
        return;
      }
      const saved = await client.resume(code);
      if (saved) await enter(saved, client);
    });
  }, [client]);
  const stale = !!remote?.revision && remote.revision !== base?.revision;
  const unsafePush = wouldEraseRemote(data, remote?.data);
  useEffect(() => {
    ask(undefined);
  }, [view]);
  if (!["account", "backup", "groups"].includes(view)) return null;
  if (view !== "account" && (!account || !client))
    return (
      <section className="tile stack">
        <h2>{view === "groups" ? "Nhóm học tập" : "Đồng bộ cá nhân"}</h2>
        <p>
          {busy
            ? "Đang kiểm tra tài khoản…"
            : "Đăng nhập để sử dụng tính năng này."}
        </p>
        <button className="outline" onClick={openAccount}>
          Mở tài khoản
        </button>
        {view === "backup" && (
          <button className="phone outline" onClick={openGroups}>
            Nhóm học tập
          </button>
        )}
      </section>
    );
  if (session && (!account || !client)) return null;
  if (!account || !client)
    return (
      <AuthPanel
        busy={busy}
        message={message}
        onOffline={onOffline}
        clear={() => tell("")}
        recover={
          client
            ? (email) =>
                void act(async () => {
                  await client.recover(email);
                  tell(
                    "Nếu email khớp tài khoản, bạn sẽ nhận được liên kết khôi phục. Kiểm tra cả thư rác.",
                  );
                })
            : undefined
        }
        google={client ? () => void act(() => client.google()) : undefined}
        signIn={
          client
            ? (email, password) =>
                void act(async () => {
                  const a = await client.signIn(email, password);
                  await enter(a, client);
                })
            : undefined
        }
      />
    );
  if (view === "groups")
    return (
      <section className="tile stack">
        <h1>Nhóm học tập</h1>
        <GroupsPanel key={account.id} data={data} token={account.token} />
      </section>
    );
  if (view === "account")
    return (
      <Profile
        account={account}
        client={client}
        busy={busy}
        syncEnabled={syncEnabled}
        rename={(name) =>
          user((prev) =>
            prev?.id === account.id ? { ...prev, fullName: name } : prev,
          )
        }
        changeAvatar={async (blob) => {
          const image = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result));
            reader.onerror = () => reject(reader.error);
            reader.readAsDataURL(blob);
          });
          localStorage.setItem("uit-avatar:" + account.id, image);
          user((prev) =>
            prev?.id === account.id ? { ...prev, avatar: image } : prev,
          );
        }}
        openGroups={openGroups}
        logout={() =>
          void act(async () => {
            try {
              await client.logout();
            } finally {
              session?.lock();
              user(undefined);

              show(undefined);
              stamp(undefined);
            }
          })
        }
      >
        <StorageUsage />
        {session && (
          <button
            type="button"
            className="outline"
            disabled={busy || disabled}
            onClick={() =>
              void act(async () => {
                const backup = await readLegacyBackup();
                if (backup) saveFile(backup, "UITStudyHub-kho-cu.uitpack");
                tell(
                  backup
                    ? "Đã yêu cầu tải bản sao. Kho cũ vẫn được giữ nguyên."
                    : "Không có kho cũ trên trình duyệt này.",
                );
              })
            }
          >
            Xuất kho cũ kèm tệp
          </button>
        )}
      </Profile>
    );
  return (
    <section className="tile reader stack" aria-busy={busy}>
      <button className="phone outline" onClick={openGroups}>
        Nhóm học tập
      </button>
      <h2>Đồng bộ cá nhân</h2>
      <p>Trên máy · {describe(data)}</p>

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
          {unsafePush ? (
            <p role="status">
              Sổ trên máy đang trống. Chọn Tải về để khôi phục bản trực tuyến.
            </p>
          ) : (
            stale && (
              <p role="alert">
                Bản trực tuyến chưa đồng bộ với máy này. Hãy xuất bản sao trên
                máy trước khi tải về. Đã khóa gửi để tránh ghi đè.
              </p>
            )
          )}
          <div className="tools">
            <button
              disabled={busy || disabled || stale || unsafePush}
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
            {session && (
              <button
                className="outline"
                disabled={busy || disabled || !remote.data || unsafePush}
                onClick={() => ask("purge")}
              >
                Dọn bản ngoại tuyến
              </button>
            )}
          </div>
          {intent && (
            <div className="case stack">
              <p>
                {intent === "purge"
                  ? "Xóa sổ và tệp của tài khoản trên trình duyệt này nếu trùng khớp với bản trực tuyến? Kho cũ vẫn được giữ nguyên. Bạn cần có mạng để tải lại."
                  : intent === "pull"
                    ? "Thay toàn bộ sổ trên máy bằng bản trực tuyến? Hãy xuất bản sao trước."
                    : "Gửi toàn bộ sổ cá nhân, liên kết và tệp đính kèm để thay bản trực tuyến?"}
              </p>
              <div className="tools">
                <button onClick={() => ask(undefined)}>Hủy</button>
                <button
                  disabled={
                    busy ||
                    disabled ||
                    (intent === "push" && (stale || unsafePush))
                  }
                  className="primary"
                  onClick={() => act(sync)}
                >
                  Xác nhận{" "}
                  {intent === "purge"
                    ? "dọn bản ngoại tuyến"
                    : intent === "pull"
                      ? "tải về"
                      : "gửi lên"}
                </button>
              </div>
            </div>
          )}
        </>
      )}
      <p role="status">{busy ? "Đang xử lý…" : message}</p>
    </section>
  );
}
