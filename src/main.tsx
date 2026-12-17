import { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  createRepository,
  validate,
  maxBytes,
  type Note,
  type State,
  type Snapshot,
} from "./storage";
import art from "./tables.svg";
import "./styles.css";

const paths = {
  home: "M3 10L12 3 21 10V21H15V14H9V21H3Z",
  book: "M12 6Q7 3 2 5V20Q7 18 12 21Q17 18 22 20V5Q17 3 12 6V21",
  redo: "M3 5V11H9 M3 11A9 9 0 1 1 5 18",
  right: "M4 12H20M14 6L20 12 14 18",
  back: "M20 12H4M10 6L4 12 10 18",
  moon: "M20 15A9 9 0 0 1 9 3A9 9 0 1 0 20 15Z",
  sun: "M17 12A5 5 0 1 1 7 12A5 5 0 1 1 17 12M12 2V4M12 20V22M2 12H4M20 12H22M5 5L6 6M18 18L19 19M5 19L6 18M18 6L19 5",
  db: "M3 6A9 3 0 1 0 21 6A9 3 0 1 0 3 6V18C3 22 21 22 21 18V6M3 12C3 16 21 16 21 12",
  cpu: "M5 5H19V19H5ZM9 9H15V15H9ZM9 2V5M15 2V5M9 19V22M15 19V22M2 9H5M2 15H5M19 9H22M19 15H22",
  check: "M4 12L9 17 20 6",
  chev: "M9 6L15 12 9 18",
  layers: "M2 7L12 2 22 7 12 12ZM2 12L12 17 22 12M2 17L12 22 22 17",
  eye: "M2 12Q12 -3 22 12Q12 27 2 12ZM15 12A3 3 0 1 1 9 12A3 3 0 1 1 15 12",
  more: "M4 6H20M4 12H20M4 18H20",
};
function Icon({ name }: { name: keyof typeof paths }) {
  return (
    <svg aria-hidden="true" className="ic" viewBox="0 0 24 24">
      <path d={paths[name]} />
    </svg>
  );
}
const examples: Note[] = [
  {
    id: "sample-sql",
    course: "IT004 · Cơ sở dữ liệu",
    title: "WHERE và HAVING",
    body: "WHERE lọc từng dòng trước khi nhóm. HAVING lọc các nhóm sau khi tổng hợp.\n\nVí dụ · Tìm khách hàng có ít nhất ba đơn đã giao.\n\nSELECT ma_kh, COUNT(*)\nFROM don_hang\nWHERE trang_thai = 'Da giao'\nGROUP BY ma_kh\nHAVING COUNT(*) >= 3;",
  },
  {
    id: "sample-os",
    course: "IT007 · Hệ điều hành",
    title: "Tiến trình và chương trình",
    body: "Chương trình là tập lệnh được lưu trong tệp. Khi hệ điều hành chạy chương trình, nó tạo một tiến trình để theo dõi lần thực thi đó.\n\nMột chương trình có thể tạo ra nhiều tiến trình. Mỗi tiến trình có trạng thái riêng.",
  },
];
const repo = createRepository();
function download(data: Snapshot) {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(data)], { type: "application/json" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download =
    "uit-" + new Date().toISOString().slice(0, 10) + ".studyhub.json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
function App() {
  const [state, setState] = useState<State>();
  const [night, setNight] = useState(false);
  const [page, setPage] = useState<"home" | "edit" | "backup">("home");
  const [draft, setDraft] = useState<Note>();
  const [pending, setPending] = useState<Snapshot>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const main = useRef<HTMLElement>(null);
  useEffect(() => {
    repo
      .load()
      .then(setState)
      .catch(() =>
        setError(
          "Không thể mở kho trên trình duyệt này. Hãy kiểm tra quyền lưu trữ rồi tải lại. Không xóa dữ liệu trang.",
        ),
      );
  }, []);
  const notes = state?.data.notes ?? [];
  const latest = notes.find((n) => n.id === state?.data.current) ?? notes[0];
  const dirty =
    draft &&
    (notes.find((n) => n.id === draft.id) ??
      examples.find((n) => n.id === draft.id) ?? {
        body: "",
        course: "",
        title: "",
      });
  const changed =
    !!draft &&
    !!dirty &&
    (draft.body !== dirty.body ||
      draft.title !== dirty.title ||
      draft.course !== dirty.course);
  useEffect(() => {
    if (!changed) return;
    function warn(e: BeforeUnloadEvent) {
      e.preventDefault();
      e.returnValue = true;
    }
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [changed]);
  function go(to: typeof page, note?: Note) {
    if (busy || (changed && !confirm("Bỏ thay đổi chưa lưu?"))) return;
    setNotice("");
    setError("");
    setPending(undefined);
    setDraft(note);
    setPage(to);
    main.current?.focus();
    window.scrollTo(0, 0);
  }
  function edit(n?: Note) {
    go(
      "edit",
      n ?? { course: "", title: "", body: "", id: crypto.randomUUID() },
    );
  }
  async function commit(data: Snapshot, msg: string, stay = false) {
    if (!state || busy) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const next = await repo.save(data, state.revision);
      setState(next);
      setNotice(msg);
      setPending(undefined);
      if (!stay) {
        setDraft(undefined);
        setPage("home");
        window.scrollTo(0, 0);
      }
    } catch (e) {
      setError(
        e instanceof Error && e.name === "Error"
          ? e.message
          : "Không thể ghi vào trình duyệt. Kiểm tra dung lượng và tải bản nháp trước khi rời trang.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function preview(file: File) {
    setPending(undefined);
    setError("");
    setBusy(true);
    try {
      if (file.size > maxBytes) throw Error();
      setPending(validate(JSON.parse(await file.text())));
    } catch {
      setError(
        "Không thể nhập tệp. Hãy chọn bản sao hợp lệ tối đa 5 MB. Dữ liệu trên máy chưa thay đổi.",
      );
    } finally {
      setBusy(false);
    }
  }
  const brand = (
    <button className="brand" onClick={() => go("home")}>
      <svg width="30" height="30" viewBox="0 0 32 32" aria-hidden="true">
        <rect width="32" height="32" fill="#2455bc" rx="9" />
        <path d="M6 8L14 11V25L6 21Z" fill="#fff" />
        <path d="M17 11L26 7V20L17 25Z" fill="#b4d6ff" />
        <path d="M17 11V16L26 12V7Z" fill="#ffca65" />
      </svg>
      <span>
        UIT<b>StudyHub</b>
      </span>
    </button>
  );
  const nav = (
    <>
      <button
        className={page === "home" ? "on" : ""}
        onClick={() => go("home")}
      >
        <Icon name="home" />
        Hôm nay
      </button>
      <button
        className={page === "edit" ? "on" : ""}
        onClick={() => edit(latest)}
      >
        <Icon name="book" />
        Sổ tay
      </button>
      <button
        className={page === "backup" ? "on" : ""}
        onClick={() => go("backup")}
      >
        <Icon name="db" />
        Dữ liệu
      </button>
    </>
  );
  function list(items: Note[]) {
    return (
      <section className="tile list">
        {items.map((n, i) => (
          <button key={n.id} className="subject" onClick={() => edit(n)}>
            <span className={"badge " + (i % 2 ? "jade" : "")}>
              <Icon name={i % 2 ? "cpu" : "db"} />
            </span>
            <span>
              <strong>{n.title}</strong>
              <small>{n.course}</small>
            </span>
            <span className="push">
              <Icon name="chev" />
            </span>
          </button>
        ))}
      </section>
    );
  }
  return (
    <div className={"hub " + (night ? "night" : "")}>
      <aside>
        {brand}
        <nav>{nav}</nav>
        {notes.length > 0 && (
          <nav>
            <div className="cap">Môn học</div>
            {[...new Set(notes.map((n) => n.course))].map((c, i) => (
              <button
                key={c}
                onClick={() => edit(notes.find((n) => n.course === c))}
              >
                <span
                  className="pin"
                  style={{ background: i % 2 ? "#2fa984" : "#4977e3" }}
                />
                {c}
              </button>
            ))}
          </nav>
        )}
        <div className="menuBottom">
          <small>Lưu trên trình duyệt này</small>
        </div>
      </aside>
      <div style={{ minWidth: 0 }}>
        <header className="row between">
          <div className="phone">{brand}</div>
          <div className="desk sub">
            Sổ tay cá nhân　/　
            {page === "home"
              ? "Hôm nay"
              : page === "edit"
                ? "Bài học"
                : "Dữ liệu"}
          </div>
          <div className="row">
            <button
              aria-label={night ? "Giao diện sáng" : "Giao diện tối"}
              onClick={() => setNight(!night)}
            >
              <Icon name={night ? "sun" : "moon"} />
            </button>
            <button aria-label="Sao lưu dữ liệu" onClick={() => go("backup")}>
              <Icon name="db" />
            </button>
          </div>
        </header>
        <main ref={main} tabIndex={-1}>
          {error && page !== "edit" && (
            <p role="alert" className="error alert">
              {error}
            </p>
          )}
          {!state && !error && <p>Đang mở sổ…</p>}
          {state && page === "home" && (
            <>
              <div className="pageTitle">
                <h1>Hôm nay</h1>
                <button className="outline" onClick={() => edit()}>
                  ＋ Tạo bài
                </button>
              </div>
              <div role="status" className="highlight">
                {notice}
              </div>
              <div className="grid">
                <section className="hero">
                  <img className="art" src={art} alt="" />
                  <span className="cap">
                    {latest?.course ?? "Sổ tay cá nhân"}
                  </span>
                  <h2>{latest?.title ?? "Bài học đầu tiên"}</h2>
                  <small>
                    {latest
                      ? "Mở lại bài đã lưu gần nhất"
                      : "Ghi lại kiến thức theo từng môn học."}
                  </small>
                  <button onClick={() => edit(latest)}>
                    {latest ? "Học tiếp" : "Viết bài đầu tiên"}{" "}
                    <Icon name="right" />
                  </button>
                </section>
                <section className="tile stack review">
                  <span className="badge jade">
                    <Icon name="db" />
                    Trên máy
                  </span>
                  <div>
                    <h2>{notes.length} bài đã lưu</h2>
                    <small>Xuất bản sao trước khi chuyển thiết bị.</small>
                  </div>
                  <button className="outline" onClick={() => go("backup")}>
                    Quản lý dữ liệu
                  </button>
                </section>
              </div>
              {notes.length > 0 && (
                <>
                  <h2>Bài của bạn</h2>
                  {list(notes)}
                </>
              )}
              {examples.some((n) => !notes.some((v) => v.id === n.id)) && (
                <>
                  <h2 className="gap">Bài mẫu</h2>
                  <p className="sub">
                    Mở để đọc và chỉnh sửa. Chỉ lưu khi bạn chọn Lưu bài.
                  </p>
                  {list(
                    examples.filter((n) => !notes.some((v) => v.id === n.id)),
                  )}
                </>
              )}
            </>
          )}
          {state && page === "edit" && draft && (
            <>
              <button onClick={() => go("home")}>
                <Icon name="back" />
                Hôm nay
              </button>
              <section className="tile reader stack">
                <h1>
                  {notes.some((n) => n.id === draft.id)
                    ? "Chỉnh sửa bài"
                    : "Ghi bài"}
                </h1>
                <form
                  className="stack"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!draft.course.trim() || !draft.title.trim()) {
                      setError("Nhập môn học và tên bài.");
                      return;
                    }
                    void commit(
                      {
                        version: 2,
                        current: draft.id,
                        notes: [
                          draft,
                          ...notes.filter((n) => n.id !== draft.id),
                        ],
                      },
                      "Đã lưu trên máy",
                      true,
                    );
                  }}
                >
                  <label>
                    Môn học
                    <input
                      disabled={busy}
                      required
                      maxLength={180}
                      placeholder="IT004 · Cơ sở dữ liệu"
                      value={draft.course}
                      onChange={(e) =>
                        setDraft({ ...draft, course: e.target.value })
                      }
                    />
                  </label>
                  <label>
                    Tên bài
                    <input
                      disabled={busy}
                      required
                      maxLength={180}
                      value={draft.title}
                      onChange={(e) =>
                        setDraft({ ...draft, title: e.target.value })
                      }
                    />
                  </label>
                  <label>
                    Ghi chú
                    <textarea
                      disabled={busy}
                      rows={9}
                      value={draft.body}
                      onChange={(e) =>
                        setDraft({ ...draft, body: e.target.value })
                      }
                    />
                  </label>
                  {error && (
                    <p role="alert" className="error">
                      {error}
                    </p>
                  )}
                  <span className="sub" role="status">
                    {busy
                      ? "Đang lưu…"
                      : error ||
                          changed ||
                          !notes.some((n) => n.id === draft.id)
                        ? "Chưa lưu"
                        : notice || "Đã lưu trên máy"}
                  </span>
                  <div className="actions">
                    {error && (
                      <button
                        type="button"
                        className="outline"
                        onClick={() =>
                          download({
                            version: 2,
                            current: draft.id,
                            notes: [draft],
                          })
                        }
                      >
                        Tải bản nháp
                      </button>
                    )}
                    <button className="primary" disabled={busy}>
                      <Icon name="check" />
                      Lưu bài
                    </button>
                  </div>
                </form>
              </section>
            </>
          )}
          {state && page === "backup" && (
            <section className="tile stack reader">
              <h1>Dữ liệu cá nhân</h1>
              <p>
                {notes.length} bài trên trình duyệt này. Bản sao chứa nội dung
                ghi chú chưa mã hóa. Hãy cất tệp ở nơi riêng tư.
              </p>
              <button className="primary" onClick={() => download(state.data)}>
                Xuất bản sao
              </button>
              <label>
                Khôi phục từ tệp JSON
                <input
                  ref={input}
                  type="file"
                  disabled={busy}
                  accept=".json"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void preview(f);
                  }}
                />
              </label>
              {pending && (
                <div className="stack case">
                  <h2>Xem trước · {pending.notes.length} bài</h2>
                  <p>
                    {pending.notes
                      .slice(0, 3)
                      .map((n) => n.title)
                      .join(" · ")}
                  </p>
                  <p>
                    Nhập sẽ thay toàn bộ {notes.length} bài trên máy. Hãy xuất
                    bản sao hiện tại trước khi thay.
                  </p>
                  <div className="actions">
                    <button
                      disabled={busy}
                      onClick={() => {
                        setPending(undefined);
                        if (input.current) input.current.value = "";
                      }}
                    >
                      Hủy
                    </button>
                    <button
                      className="primary"
                      disabled={busy}
                      onClick={() =>
                        void commit(pending, "Đã khôi phục dữ liệu")
                      }
                    >
                      Xác nhận thay thế
                    </button>
                  </div>
                </div>
              )}
            </section>
          )}
        </main>
        <nav className="phone dock">{nav}</nav>
      </div>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
