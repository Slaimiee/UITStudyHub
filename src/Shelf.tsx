import { useMemo } from "react";
import { createSearchIndex } from "./searchIndex";
import {
  useEffect,
  useState,
  useRef,
  lazy,
  Suspense,
  type FormEvent,
} from "react";
import {
  local,
  allowed,
  prepare,
  formatBytes,
  saveFile,
  type Payload,
  type Stored,
} from "./files";
import { safeUrl, usesDocument, type Resource } from "./resources";
import { courseFor, uid, type Lesson, type Library } from "./study";
import { StorageManager } from "./StorageManager";
import "./shelf.css";

const PdfReader = lazy(() =>
  import("./PdfReader").then((m) => ({ default: m.PdfReader })),
);
type Props = {
  data: Library;
  saving: boolean;
  transact: (data: Library, files?: Payload[]) => Promise<void>;
  change: (data: Library, delay?: number) => void;
  read: (note: Lesson) => void;
  source: { id: string; page?: number; seconds?: number; position?: number };
  create: () => void;
};
function label(url: string) {
  if (!url) return "";
  const host = new URL(url).hostname;
  if (["drive.google.com", "docs.google.com"].includes(host))
    return "Google Drive";
  if (
    ["1drv.ms", "onedrive.live.com", "onedrive.com"].includes(host) ||
    host.endsWith(".sharepoint.com")
  )
    return "OneDrive";
  if (["notebooklm.google.com", "notebooklm.google"].includes(host))
    return "NotebookLM";
  return host;
}
function youtube(url: string) {
  if (!url) return "";
  const u = new URL(url);
  const id =
    u.hostname === "youtu.be"
      ? u.pathname.slice(1)
      : ["www.youtube.com", "youtube.com", "m.youtube.com"].includes(u.hostname)
        ? u.searchParams.get("v")
        : "";
  return id && /^[\w-]{11}$/.test(id) ? id : "";
}
function linkFor(d: Resource) {
  const url = new URL(d.url);
  if (youtube(d.url) && d.start) url.searchParams.set("t", d.start + "s");
  return url.href;
}
function errorText(e: unknown) {
  if (e instanceof Error && e.name === "Error") return e.message;
  return "Không thể lưu. Kiểm tra dung lượng, dữ liệu nhập và quyền lưu trữ của trình duyệt.";
}
function Thumb({ d }: { d: Resource }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [url, set] = useState("");
  useEffect(() => {
    if (d.type !== "Ảnh" || !ref.current) return;
    let stopped = false,
      object = "";
    const obs = new IntersectionObserver(([item]) => {
      if (!item.isIntersecting) return;
      obs.disconnect();
      void local
        .read(d.hash)
        .then((blob) => createImageBitmap(blob, { resizeWidth: 110 }))
        .then((image) => {
          const canvas = document.createElement("canvas");
          canvas.width = 110;
          canvas.height = 110;
          const w = Math.min(image.width, image.height);
          canvas
            .getContext("2d")
            ?.drawImage(
              image,
              (image.width - w) / 2,
              (image.height - w) / 2,
              w,
              w,
              0,
              0,
              110,
              110,
            );
          image.close();
          canvas.toBlob(
            (b) => {
              if (b && !stopped) {
                object = URL.createObjectURL(b);
                set(object);
              }
            },
            "image/webp",
            0.75,
          );
        })
        .catch(() => {});
    });
    obs.observe(ref.current);
    return () => {
      obs.disconnect();
      stopped = true;
      if (object) URL.revokeObjectURL(object);
    };
  }, [d.hash, d.type]);
  return (
    <span ref={ref} className={"fileTile ft" + d.type.split(" ")[0]}>
      {url ? (
        <img src={url} alt="" />
      ) : (
        {
          "Văn bản": "TXT",
          PDF: "PDF",
          Word: "W",
          PowerPoint: "P",
          Ảnh: "Ảnh",
          "Âm thanh": "Âm",
          Video: "▶",
          "Liên kết": "↗",
        }[d.type]
      )}
    </span>
  );
}
function ImportForm({
  data,
  save,
  cancel,
  course,
  original,
}: {
  data: Library;
  course: string;
  original?: Resource;
  cancel: () => void;
  save: (d: Resource, files: Payload[]) => Promise<void>;
}) {
  const [external, setExternal] = useState(!!original?.url);
  const [cid, select] = useState(
    original?.course ||
      course ||
      data.courses.find((c) => !c.archived)?.id ||
      "",
  );
  const [title, setTitle] = useState(original?.title || "");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [url, setUrl] = useState(original?.url || "");
  const [file, setFile] = useState<File>();
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const form = new FormData(e.currentTarget);
    const value = (k: string) => String(form.get(k) ?? "").trim();
    setBusy(true);
    setMessage("");
    try {
      if (!cid || !title.trim() || !value("source"))
        throw Error("Chọn môn và nhập tên, nguồn tài liệu.");
      if (external && !safeUrl(url))
        throw Error(
          "Chỉ chấp nhận liên kết HTTPS không chứa tài khoản hoặc mật khẩu.",
        );
      if (!external && !original && !file) throw Error("Hãy chọn tệp gốc.");
      const upload =
        file && !external ? await prepare(file, file.name) : undefined;
      const start = Number(value("start")),
        end = Number(value("end"));
      if (end && end <= start)
        throw Error("Mốc kết thúc phải sau mốc bắt đầu.");
      const item: Resource = {
        index: original?.index,
        id: original?.id ?? uid(),
        title: title.trim(),
        course: cid,
        lesson: value("lesson"),
        source: value("source"),
        rights: value("rights") as Resource["rights"],
        type: upload?.type ?? original?.type ?? "Liên kết",
        name: upload ? file!.name : (original?.name ?? ""),
        hash: upload?.hash ?? original?.hash ?? "",
        size: upload?.size ?? original?.size ?? 0,
        url: external ? url.trim() : "",
        page: Number(value("page")) || 1,
        start,
        end,
        resume: original?.resume ?? 0,
        memo: value("memo"),
      };
      if (mounted.current) await save(item, upload ? [upload] : []);
    } catch (err) {
      setMessage(errorText(err));
    } finally {
      setBusy(false);
    }
  }
  return (
    <form className="tile stack importDoc" onSubmit={submit}>
      <div className="pageTitle">
        <h2>{original ? "Sửa thông tin nguồn" : "Thêm tài liệu"}</h2>
        <button type="button" disabled={busy} onClick={cancel}>
          Hủy
        </button>
      </div>
      {!original && (
        <div className="tools">
          {["Tệp trên máy", "Liên kết"].map((s, i) => (
            <button
              key={s}
              type="button"
              className={external === !!i ? "on" : ""}
              aria-pressed={external === !!i}
              onClick={() => {
                setExternal(!!i);
                setMessage("");
              }}
            >
              {s}
            </button>
          ))}
        </div>
      )}
      {external ? (
        <label>
          Địa chỉ HTTPS
          <input
            required
            type="url"
            maxLength={4096}
            placeholder="Google Drive, OneDrive, NotebookLM…"
            value={url}
            readOnly={!!original}
            onChange={(e) => setUrl(e.target.value)}
          />
          <small>Chỉ lưu liên kết. Quyền xem do trang nguồn quản lý.</small>
        </label>
      ) : !original ? (
        <label>
          Chọn tệp
          <input
            type="file"
            required
            accept={allowed}
            onChange={(e) => {
              const f = e.target.files?.[0];
              setFile(f);
              if (f) setTitle(f.name.slice(0, 400));
            }}
          />
          <small>
            PDF, Word, PowerPoint, JPG, PNG, WebP, MP3, WAV, M4A, MP4 · tối đa
            64 MiB mỗi tệp.
          </small>
        </label>
      ) : null}
      <label>
        Tên tài liệu
        <input
          maxLength={400}
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
      </label>
      <div className="docPair">
        <label>
          Môn và kỳ
          <select
            disabled={!!original}
            value={cid}
            onChange={(e) => select(e.target.value)}
            required
          >
            {data.courses
              .filter((c) => !c.archived || c.id === cid)
              .map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code} · {c.name} / {c.term}
                </option>
              ))}
          </select>
        </label>
        <label>
          Gắn vào bài
          <select key={cid} name="lesson" defaultValue={original?.lesson || ""}>
            <option value="">Chung cho môn</option>
            {data.notes
              .filter((n) => courseFor(data, n).id === cid)
              .map((n) => (
                <option value={n.id} key={n.id}>
                  {n.title}
                </option>
              ))}
          </select>
        </label>
      </div>
      <div className="docPair">
        <label>
          Nguồn tài liệu
          <input
            required
            name="source"
            maxLength={400}
            defaultValue={original?.source}
            placeholder="Ví dụ: Ghi chú tự soạn"
          />
        </label>
        <label>
          Quyền sử dụng
          <select name="rights" defaultValue={original?.rights}>
            {["Cá nhân", "Được phép sử dụng", "Đã công bố"].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
      </div>
      <div className="docPair">
        <label>
          Trang hoặc slide
          <input
            type="number"
            min={1}
            max={100000}
            name="page"
            defaultValue={original?.page ?? 1}
          />
        </label>
        <div className="docPair">
          <label>
            Từ giây
            <input
              type="number"
              min={0}
              max={999999}
              name="start"
              defaultValue={original?.start ?? 0}
            />
          </label>
          <label>
            Đến giây
            <input
              type="number"
              min={0}
              max={999999}
              name="end"
              defaultValue={original?.end || ""}
            />
          </label>
        </div>
      </div>
      <label>
        Ghi chú nguồn
        <textarea
          name="memo"
          rows={3}
          maxLength={10000}
          defaultValue={original?.memo}
        />
      </label>
      <small>
        Chỉ lưu tài liệu bạn được phép sử dụng. Tệp và ghi chú nằm trên trình
        duyệt này.
      </small>
      {message && (
        <p className="error" role="alert">
          {message}
        </p>
      )}
      <button className="primary" disabled={busy}>
        {busy ? "Đang kiểm tra…" : "Lưu tài liệu"}
      </button>
    </form>
  );
}

function LocalView({
  d,
  initial,
  save,
}: {
  d: Resource;
  initial?: number;
  save: (d: Resource) => void;
}) {
  const [file, setFile] = useState<Blob>();
  const [url, setUrl] = useState("");
  const [message, setMessage] = useState("");
  const [page, setPage] = useState(initial ?? d.page);
  const media = useRef<HTMLMediaElement | null>(null);
  useEffect(() => {
    let active = true,
      src = "";
    void local
      .read(d.hash)
      .then((b) => {
        if (active) {
          setFile(b);
          src = URL.createObjectURL(b);
          setUrl(src);
        }
      })
      .catch(() =>
        setMessage("Không đọc được tệp gốc. Hãy thử khôi phục bản sao."),
      );
    return () => {
      active = false;
      if (src) URL.revokeObjectURL(src);
    };
  }, [d.hash]);
  if (message)
    return (
      <p className="error" role="alert">
        {message}
      </p>
    );
  if (!file) return <p role="status">Đang mở tệp…</p>;
  const Tag = d.type === "Video" ? "video" : "audio";
  return (
    <>
      <div className="pageTitle">
        <small>
          {d.type} · {formatBytes(d.size)}
        </small>
        <div className="tools">
          {d.type === "PDF" && (
            <button
              className="outline"
              disabled={page === d.page}
              onClick={() => save({ ...d, page })}
            >
              Ghim trang {page}
            </button>
          )}
          <button className="outline" onClick={() => saveFile(file, d.name)}>
            Tải bản gốc
          </button>
        </div>
      </div>
      {d.type === "PDF" ? (
        <Suspense fallback={<p>Đang mở PDF…</p>}>
          <PdfReader blob={file} page={page} onPage={setPage} />
        </Suspense>
      ) : d.type === "Ảnh" ? (
        <img className="localImage" alt={d.title} src={url} />
      ) : ["Video", "Âm thanh"].includes(d.type) ? (
        <>
          <Tag
            controls
            preload="metadata"
            src={url}
            ref={(el) => {
              media.current = el;
            }}
            onLoadedMetadata={(e) => {
              e.currentTarget.currentTime = d.resume || d.start;
            }}
            onTimeUpdate={(e) => {
              if (
                d.end &&
                e.currentTarget.currentTime >= d.end &&
                !e.currentTarget.paused
              )
                e.currentTarget.pause();
            }}
            onPause={(e) =>
              save({
                ...d,
                resume: e.currentTarget.ended
                  ? 0
                  : Math.floor(e.currentTarget.currentTime),
              })
            }
          />
          <div className="tools">
            <button
              className="outline"
              onClick={() =>
                save({
                  ...d,
                  memo: (
                    d.memo +
                    "\n[" +
                    Math.floor(media.current?.currentTime ?? 0) +
                    "s] "
                  ).trimStart(),
                })
              }
            >
              Ghi mốc vào chú thích
            </button>
            <small>Tạm dừng để lưu vị trí nghe hoặc xem.</small>
          </div>
        </>
      ) : (
        <p className="call">
          Giữ bản gốc Office. Mở tệp bằng ứng dụng trên máy nếu bạn tin cậy
          nguồn.
        </p>
      )}
    </>
  );
}
function External({ d }: { d: Resource }) {
  const [embed, toggle] = useState(false);
  const video = youtube(d.url);
  return (
    <>
      <div className="tools">
        <a
          className="primary"
          href={linkFor(d)}
          rel="noopener noreferrer"
          target="_blank"
        >
          Mở {label(d.url)} ↗
        </a>
        {video && (
          <button className="outline" onClick={() => toggle(!embed)}>
            {embed ? "Đóng video" : "Tải trình phát YouTube"}
          </button>
        )}
      </div>
      {video && (
        <small>
          Chỉ kết nối YouTube khi bạn chọn mở hoặc tải trình phát. Mốc bắt đầu{" "}
          {d.start}s{d.end ? " · kết thúc " + d.end + "s" : ""}.
        </small>
      )}
      {embed && video && (
        <iframe
          title={d.title}
          className="videoFrame"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
          src={
            "https://www.youtube-nocookie.com/embed/" +
            video +
            "?start=" +
            d.start +
            (d.end ? "&end=" + d.end : "")
          }
        />
      )}
    </>
  );
}
export function Shelf({
  data,
  change,
  transact,
  source,
  read,
  create,
  saving,
}: Props) {
  const [detail, select] = useState(source.id);
  const [initial, setInitial] = useState(source.page);
  const [tab, setTab] = useState<"docs" | "stats" | "add" | "edit">("docs");
  const [files, setFiles] = useState<Stored[]>([]);
  const [cid, course] = useState(""),
    [query, search] = useState("");
  const [message, notify] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [limit, more] = useState(25);
  const refresh = () => local.list().then(setFiles);
  useEffect(() => {
    void refresh().catch(() => setError("Không thể đọc dung lượng."));
  }, [tab]);
  const doc = data.docs.find((d) => d.id === detail);
  const find = useMemo(
    () =>
      createSearchIndex(data.docs, (d) =>
        [
          d.title,
          d.name,
          d.source,
          d.memo,
          d.type,
          d.url ? label(d.url) : "",
        ].join(" "),
      ),
    [data.docs],
  );
  const matched = find(query).filter((d) => !cid || d.course === cid);
  const courseName = (id: string) => {
    const c = data.courses.find((c) => c.id === id)!;
    return (
      (c.code || c.name) + " · " + c.term + (c.archived ? " · Đã lưu trữ" : "")
    );
  };
  function update(d: Resource) {
    change(
      { ...data, docs: data.docs.map((x) => (x.id === d.id ? d : x)) },
      300,
    );
  }
  function reset() {
    select("");
    setInitial(undefined);
    setTab("docs");
    notify("");
    setError("");
  }
  async function save(d: Resource, files: Payload[]) {
    const exists = tab === "edit";
    const duplicate =
      !exists && d.hash && data.docs.some((old) => old.hash === d.hash);
    setBusy(true);
    try {
      await transact(
        {
          ...data,
          docs: exists
            ? data.docs.map((old) => (old.id === d.id ? d : old))
            : [d, ...data.docs],
        },
        files,
      );
      reset();
      select(d.id);
      notify(
        duplicate
          ? "Tệp trùng nội dung. Đã dùng chung bản gốc, không tốn thêm dung lượng tệp."
          : "Đã lưu tài liệu trên máy.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function unlink(d: Resource) {
    if (
      usesDocument(data, d.id) ||
      data.courses.some((c) =>
        c.studio?.papers.some((p) =>
          p.items.some((q) => q.source === d.id || q.refs?.includes(d.id)),
        ),
      )
    ) {
      setError(
        "Nguồn đang dùng trong ngân hàng đề. Giữ lại để không mất dẫn chứng.",
      );
      return;
    }
    if (
      !confirm("Gỡ tài liệu này? Tệp gốc được giữ tới khi bạn dọn dung lượng.")
    )
      return;
    setBusy(true);
    try {
      await transact({ ...data, docs: data.docs.filter((x) => x.id !== d.id) });
      reset();
      notify(
        "Đã gỡ tham chiếu. Kiểm tra mục Dung lượng để dọn tệp không dùng.",
      );
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }
  const lesson = data.notes.find((n) => n.id === doc?.lesson);
  if (tab === "add" || tab === "edit")
    return (
      <ImportForm
        data={data}
        course={cid}
        save={save}
        cancel={() => setTab("docs")}
        original={tab === "edit" ? doc : undefined}
      />
    );
  return (
    <div className="stack shelf">
      <div className="pageTitle">
        <h1>Thư viện</h1>
        <div className="tools">
          {tab === "stats" || doc ? (
            <button className="outline" onClick={reset}>
              Về thư viện
            </button>
          ) : (
            <>
              <button className="outline" onClick={() => setTab("stats")}>
                Dung lượng
              </button>
              <button
                className="primary"
                disabled={saving || busy}
                onClick={() => {
                  if (!data.courses.some((c) => !c.archived)) {
                    create();
                    return;
                  }
                  if (data.courses.find((c) => c.id === cid)?.archived)
                    course("");
                  setTab("add");
                }}
              >
                {data.courses.some((c) => !c.archived)
                  ? "＋ Thêm tài liệu"
                  : "Tạo môn trước"}
              </button>
            </>
          )}
        </div>
      </div>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {message && (
        <p role="status" className="highlight">
          {message}
        </p>
      )}
      {tab === "stats" ? (
        <StorageManager
          data={data}
          files={files}
          remove={async (hash) => {
            if (saving || data.docs.some((d) => d.hash === hash))
              throw Error("Vui lòng đợi lưu xong và kiểm tra lại tham chiếu.");
            await local.remove(hash);
            await refresh();
          }}
        />
      ) : doc ? (
        <section className="tile stack">
          <div className="pageTitle">
            <span className="cap">{courseName(doc.course)}</span>
            <div className="tools">
              <button
                className="outline"
                disabled={saving || busy}
                onClick={() => setTab("edit")}
              >
                Sửa nguồn
              </button>
              <button
                disabled={saving || busy}
                onClick={() => void unlink(doc)}
              >
                Gỡ tài liệu
              </button>
            </div>
          </div>
          <h2>{doc.title}</h2>
          <p className="sub">
            {doc.index && (
              <span>
                {doc.index.kind} ·{" "}
                {doc.index.stale
                  ? "Cần xem xét lại nguồn cũ"
                  : "Đã lập chỉ mục"}{" "}
                ·{" "}
              </span>
            )}
            {doc.source} · {doc.rights} ·{" "}
            {!doc.url && (
              <>
                {doc.type === "PowerPoint" ? "Slide" : "Trang"}{" "}
                {initial ?? doc.page}
              </>
            )}
            {doc.type !== "PDF" &&
              doc.index &&
              source.id === doc.id &&
              source.position !== undefined && (
                <span style={{ display: "block", whiteSpace: "pre-wrap" }}>
                  {doc.index.segments[source.position]?.text}
                </span>
              )}
          </p>
          {doc.url ? (
            <External
              d={
                doc.id === source.id && source.seconds !== undefined
                  ? { ...doc, start: source.seconds }
                  : doc
              }
            />
          ) : (
            <LocalView d={doc} initial={initial} save={update} />
          )}
          {lesson && !courseFor(data, lesson).archived && (
            <div>
              <button className="on" onClick={() => read(lesson)}>
                Bài liên quan · {lesson.title} →
              </button>
            </div>
          )}
          <label>
            Chú thích cá nhân
            <textarea
              rows={3}
              maxLength={10000}
              value={doc.memo}
              onChange={(e) => update({ ...doc, memo: e.target.value })}
            />
          </label>
          <small>
            {saving ? "Đang lưu…" : "Ghi chú tự lưu trên trình duyệt này."}
          </small>
        </section>
      ) : (
        <>
          <div className="docPair">
            <label>
              Tìm tài liệu
              <input
                type="search"
                value={query}
                onChange={(e) => search(e.target.value)}
                placeholder="Tên, nguồn, loại tệp, ghi chú…"
              />
            </label>
            <label>
              Lọc theo môn
              <select value={cid} onChange={(e) => course(e.target.value)}>
                <option value="">Tất cả học kỳ</option>
                {data.courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {courseName(c.id)} · {c.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {!data.docs.length ? (
            <section className="tile stack">
              <span className="cap">
                {import.meta.env.MODE === "desktop"
                  ? "Kho trên ổ đĩa"
                  : "Kho cá nhân · 256 MiB"}
              </span>
              <h2>Lưu tệp hoặc gắn liên kết</h2>
              <p>
                Đọc PDF ngay trong sổ tay. Với tài liệu đã có trên Drive,
                OneDrive hoặc NotebookLM, chỉ cần lưu đường dẫn.
              </p>
              <small>
                Tệp chỉ nằm trên trình duyệt này. Vào Dữ liệu để xuất bản sao
                kèm tệp.
              </small>
            </section>
          ) : (
            <section className="tile list">
              <p className="sub">{matched.length} tài liệu</p>
              {matched.slice(0, limit).map((d) => (
                <button
                  key={d.id}
                  className="subject"
                  onClick={() => {
                    reset();
                    select(d.id);
                  }}
                >
                  <Thumb d={d} />
                  <span>
                    <strong>{d.title}</strong>
                    <small>
                      {courseName(d.course)} ·{" "}
                      {d.url ? label(d.url) : formatBytes(d.size)} · {d.source}
                    </small>
                  </span>
                  <span className="push">→</span>
                </button>
              ))}
              {matched.length > limit && (
                <button onClick={() => more(limit + 25)}>Xem thêm</button>
              )}
            </section>
          )}
        </>
      )}
    </div>
  );
}
