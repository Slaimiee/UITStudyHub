import { ConnectionHistory, useAgentHealth } from "./AgentHealth";
import { AgentCredentials } from "./AgentCredentials";
import {
  connectionState,
  liveClients,
  type Connection,
} from "./agentConnections";
import { useEffect, useRef, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { getCurrentWebviewWindow } from "@tauri-apps/api/webviewWindow";
import { handle, type Grant, type Pending, type Request } from "./agentSession";
import { parseLibrary, type Library } from "./study";
import type { Payload } from "./files";
type Props = {
  visible: boolean;
  onBadge: (value: string) => void;
  data: Library;
  disabled: boolean;
  save: (data: Library, files: Payload[], audit?: string) => Promise<void>;
};
type Session = Grant & { port: number; token: string };
type Log = { revision: number; at: number; label: string; undo: boolean };
const options = [
  ["read", "Đọc bài và tệp"],
  ["materials", "Quản lý tài liệu"],
  ["lessons", "Soạn bài và thẻ"],
  ["questions", "Quản lý đề và câu hỏi"],
  ["delete", "Đề nghị xóa"],
];
export default function AgentPanel(props: Props) {
  const { data, disabled } = props;
  const current = useRef(props);
  current.current = props;
  const [course, choose] = useState(""),
    [chapter, section] = useState(""),
    [permissions, permit] = useState<string[]>([]),
    [auto, mode] = useState(false),
    [name, label] = useState("Codex");
  const active = useRef<Session | null>(null),
    busy = useRef(false);
  const [session, show] = useState<Session | null>(null),
    [message, status] = useState(""),
    [ready, setReady] = useState(false);
  const pending = useRef<(Pending & { preview: string }) | null>(null);
  const [logs, history] = useState<Log[]>([]);
  const c = data.courses.find((x) => x.id === course && !x.archived);
  const refresh = () =>
    invoke<Log[]>("agent_log")
      .then(history)
      .catch(() => status("Không đọc được nhật ký."));
  useEffect(() => {
    void refresh();
  }, [data]);
  const [lastSeen, seen] = useState<number | null>(null);
  const [now, tick] = useState(Date.now);
  const [clients, setClients] = useState<Connection[]>([]);
  useEffect(() => {
    if (!session) return;
    const timer = window.setInterval(() => {
      const at = Date.now();
      tick(at);
      setClients((rows) => liveClients(rows, at));
    }, 3000);
    return () => clearInterval(timer);
  }, [session]);
  function reset() {
    seen(null);
    setClients([]);
    pending.current = null;
    active.current = null;
    show(null);
  }
  async function commit(p: Pending) {
    if (
      active.current !== p.grant ||
      current.current.data !== p.base ||
      current.current.disabled
    )
      throw Error("Kho hoặc quyền đã thay đổi. Hãy gửi lại.");
    await current.current.save(
      p.plan.data,
      p.plan.files,
      p.grant.name + " · " + p.plan.summary.join(" / ").slice(0, 1400),
    );
    pending.current = null;
    status("Đã lưu " + p.plan.summary.length + " thay đổi.");
  }
  useEffect(() => {
    let alive = true;
    const listener = getCurrentWebviewWindow().listen<Request>(
      "agent-request",
      async ({ payload: r }) => {
        const g = active.current;
        const reply = (body: unknown, code = 200) =>
          invoke("agent_reply", {
            request: r.request,
            status: code,
            body,
          }).catch(() => {});
        if (!alive || !g || g.id !== r.id) return reply({}, 403);
        const at = Date.now();
        seen(at);
        tick(at);
        if (r.path === "/tools" && r.body && "pid" in r.body) {
          const pid = r.body.pid;
          setClients((rows) => liveClients(rows, at, pid));
        }
        if (busy.current || current.current.disabled) return reply({}, 409);
        busy.current = true;
        try {
          const base = current.current.data;
          if (pending.current && r.body?.name === "submit")
            return void (await reply({}, 409));
          const out = await handle(base, g, r);
          if (!alive || active.current !== g || base !== current.current.data)
            return void (await reply({}, 409));
          if (!out.plan) return void (await reply(out.response));
          const p = {
            grant: g,
            plan: out.plan,
            base,
            id: r.request,
            preview: JSON.stringify(
              r.body.arguments.actions,
              (k, v) => (k === "base64" ? "[Tệp đính kèm]" : v),
              2,
            ),
          };
          if (g.auto && !p.plan.sensitive) {
            await commit(p);
            await reply({ state: "saved", count: p.plan.summary.length });
          } else {
            pending.current = p;
            status("Đang chờ bạn duyệt.");
            await reply({ state: "pending", id: r.request });
          }
        } catch {
          status(
            "Yêu cầu bị từ chối. Kiểm tra phạm vi, dữ liệu trùng hoặc nội dung không hợp lệ.",
          );
          await reply({}, 403);
        } finally {
          busy.current = false;
        }
      },
    );
    void listener
      .then(() => {
        if (alive) setReady(true);
      })
      .catch(() => status("Không mở được kênh Agent."));
    return () => {
      alive = false;
      active.current = null;
      void listener.then((off) => off()).catch(() => {});
      void invoke("agent_stop_all");
    };
  }, []);
  async function start() {
    if (!c || !name.trim() || active.current || busy.current) return;
    busy.current = true;
    try {
      const id = crypto.randomUUID();
      const conn = await invoke<{ port: number; token: string }>(
        "agent_start",
        { id },
      );
      const g = {
        ...conn,
        id,
        course,
        chapters: chapter ? [chapter] : [],
        name: name.trim(),
        permissions,
        auto,
      };
      active.current = g;
      show(g);
      status("");
    } catch {
      record("Không mở được phiên.");
      status("Không mở được phiên.");
    } finally {
      busy.current = false;
    }
  }
  const p = pending.current;
  const signal = connectionState(lastSeen, now);
  const { health, record, check, entries, checked } = useAgentHealth(
    session?.id,
    signal,
    session?.port,
  );
  const latestError = health?.errors.at(-1);
  const state =
    health?.listening === false
      ? "Cổng đã đóng"
      : health?.listening === null
        ? "Không rõ trạng thái"
        : signal;
  const badge = !session
    ? ""
    : p
      ? "MCP · Chờ duyệt"
      : disabled
        ? "MCP · Tạm dừng"
        : state === "Đã kết nối"
          ? "MCP · Đã nối"
          : lastSeen === null
            ? "MCP · Chờ"
            : "MCP · Ngắt";
  const { onBadge } = props;
  useEffect(() => {
    onBadge(badge);
  }, [badge, onBadge]);
  useEffect(() => () => onBadge(""), [onBadge]);
  if (!props.visible) return null;
  return (
    <section className="tile stack" aria-label="Agent Connect">
      <h2>Agent Connect</h2>
      <p>
        Chuyển trang vẫn giữ nguyên cổng, khóa và quyền. Thu hồi quyền, đổi kho,
        tải lại hoặc đóng ứng dụng sẽ kết thúc phiên.
      </p>
      {session ? (
        <>
          <div className="stack">
            <strong role="status">
              Cổng {session.port} · {state}
            </strong>
            <span>
              Khóa Agent ·{" "}
              {health === null
                ? "Đang kiểm tra"
                : health.listening === true
                  ? "Đang hoạt động"
                  : health.listening === false
                    ? "Cổng đã đóng"
                    : "Chưa xác định"}
            </span>
            {lastSeen !== null && (
              <small>
                Tín hiệu gần nhất lúc{" "}
                {new Date(lastSeen).toLocaleString("vi-VN")}
              </small>
            )}
            {disabled && (
              <small>Tạm dừng xử lý yêu cầu trong lúc kho bận.</small>
            )}
            {health?.listening === false ? (
              <p>
                Thu hồi phiên này rồi mở lại và cập nhật cổng, token trong cấu
                hình cũ.
              </p>
            ) : health?.listening === null ? (
              <p>Không đọc được trạng thái cổng. Hãy kiểm tra lại.</p>
            ) : latestError?.code === 401 &&
              latestError.at > (lastSeen ?? 0) ? (
              <p role="alert">
                Token bị từ chối. Sao chép token của phiên này vào cấu hình MCP
                cũ rồi khởi động lại MCP.
              </p>
            ) : (
              state !== "Đã kết nối" && (
                <p>
                  {lastSeen === null
                    ? "Đang chờ máy khách MCP."
                    : "Đã quá 45 giây không có tín hiệu."}{" "}
                  Nếu tiến trình còn chạy, MCP sẽ tự thử lại khi kết nối gián
                  đoạn. Nếu đã dừng, hãy mở lại MCP trong Codex. Không cần thêm
                  máy chủ mới.
                </p>
              )
            )}
            <div className="actions">
              <button
                type="button"
                className="outline"
                onClick={() => void check(true)}
              >
                Kiểm tra cổng
              </button>
            </div>
            {checked && (
              <small role="status">
                Đã kiểm tra cổng lúc{" "}
                {new Date(checked).toLocaleTimeString("vi-VN")}. Thao tác này
                không khởi động MCP.
              </small>
            )}
            <details>
              <summary>Chi tiết tiến trình ({clients.length})</summary>
              {clients.length === 0 ? (
                <p>Chưa nhận được mã tiến trình đang hoạt động.</p>
              ) : (
                <ul aria-label="Tiến trình MCP của phiên này">
                  {clients.map((row) => (
                    <li key={row.pid}>
                      PID {row.pid} ·{" "}
                      {new Date(row.seen).toLocaleTimeString("vi-VN")}
                    </li>
                  ))}
                </ul>
              )}
              <small>
                Nhiều cửa sổ có thể dùng chung cổng. Thu hồi sẽ ngắt toàn bộ
                phiên.
              </small>
            </details>
          </div>
        </>
      ) : (
        <strong>Khóa Agent · Chưa mở</strong>
      )}
      <ConnectionHistory entries={entries} />
      {!session ? (
        <fieldset className="stack" disabled={disabled || !ready}>
          <legend>Quyền trong kho này</legend>
          <label>
            Tên Agent
            <input
              maxLength={60}
              value={name}
              onChange={(e) => label(e.target.value)}
            />
          </label>
          <label>
            Môn được phép
            <select
              value={course}
              onChange={(e) => {
                choose(e.target.value);
                section("");
              }}
            >
              <option value="">Chọn môn</option>
              {data.courses
                .filter((x) => !x.archived)
                .map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.code} · {x.name} · {x.term}
                  </option>
                ))}
            </select>
          </label>
          <label>
            Phạm vi
            <select value={chapter} onChange={(e) => section(e.target.value)}>
              <option value="">Toàn môn</option>
              {c?.chapters.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.name}
                </option>
              ))}
            </select>
          </label>
          <div className="tools">
            {options.map(([key, title]) => (
              <label key={key}>
                <input
                  type="checkbox"
                  checked={permissions.includes(key)}
                  onChange={(e) =>
                    permit(
                      e.target.checked
                        ? [...permissions, key]
                        : permissions.filter((k) => k !== key),
                    )
                  }
                />{" "}
                {title}
              </label>
            ))}
          </div>
          <label>
            <input
              type="checkbox"
              checked={auto}
              onChange={(e) => mode(e.target.checked)}
            />{" "}
            Tự lưu nội dung mới. Sửa và xóa luôn cần duyệt.
          </label>
          <button
            className="primary"
            disabled={!c || !permissions.length || !name.trim()}
            onClick={start}
          >
            Mở phiên Agent
          </button>
        </fieldset>
      ) : (
        <>
          <strong>
            {session.name} · {c?.name} ·{" "}
            {chapter
              ? c?.chapters.find((h) => h.id === chapter)?.name
              : "Toàn môn"}{" "}
            · {auto ? "Tự động" : "Duyệt trước"}
          </strong>
          <p>
            {options
              .filter(([k]) => permissions.includes(k))
              .map(([, v]) => v)
              .join(" · ")}
          </p>
          <AgentCredentials
            key={session.id}
            port={session.port}
            token={session.token}
          />{" "}
          <button
            className="outline"
            onClick={async () => {
              try {
                await invoke("agent_stop_all");
                record("Thu hồi quyền · Cổng " + session.port);
                reset();
                status("Đã thu hồi.");
              } catch {
                status("Chưa thu hồi được. Hãy thử lại hoặc đóng ứng dụng.");
              }
            }}
          >
            Thu hồi quyền
          </button>
        </>
      )}
      <p role="status">{message}</p>
      {p && (
        <div className="stack">
          <h3>Xem trước thay đổi</h3>
          {p.plan.summary.map((s, i) => (
            <p key={i}>{s}</p>
          ))}
          <details>
            <summary>Nội dung Agent gửi</summary>
            <pre
              style={{
                whiteSpace: "pre-wrap",
                overflowWrap: "anywhere",
                maxHeight: 320,
                overflow: "auto",
              }}
            >
              {p.preview}
            </pre>
          </details>
          <div className="tools">
            <button
              className="outline"
              onClick={() => {
                pending.current = null;
                status("Đã từ chối.");
              }}
            >
              Từ chối
            </button>
            <button
              disabled={disabled}
              className="primary"
              onClick={() =>
                commit(p).catch(() =>
                  status(
                    "Kho đã thay đổi hoặc không thể lưu. Hãy từ chối và gửi lại.",
                  ),
                )
              }
            >
              Xác nhận lưu đợt này
            </button>
          </div>
        </div>
      )}
      <details>
        <summary>Nhật ký thay đổi dữ liệu ({logs.length})</summary>
        <p>
          Chỉ hoàn tác khi đợt này là lần ghi cuối để giữ các chỉnh sửa mới hơn.
        </p>
        {logs.map((l) => (
          <div key={l.revision}>
            <p>
              {new Date(l.at * 1000).toLocaleString("vi-VN")} · {l.label}
            </p>
            {l.undo && (
              <button
                className="outline"
                disabled={disabled || !!session}
                onClick={async () => {
                  if (!confirm("Khôi phục toàn bộ kho về ngay trước đợt này?"))
                    return;
                  try {
                    await props.save(
                      parseLibrary(
                        await invoke("agent_restore", { revision: l.revision }),
                      ),
                      [],
                      "Hoàn tác phiên bản " + l.revision,
                    );
                    status("Đã khôi phục.");
                  } catch {
                    status("Không thể khôi phục phiên bản này.");
                  }
                }}
              >
                Hoàn tác đợt này
              </button>
            )}
          </div>
        ))}
      </details>
    </section>
  );
}
