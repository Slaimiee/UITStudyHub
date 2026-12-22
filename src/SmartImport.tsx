import { useState } from "react";
import { reorder, type Library } from "./study";
import type { Payload } from "./files";
import {
  draft,
  fromFile,
  review,
  supplement,
  type Draft,
} from "./importReview";
import { transcript } from "./importAnalysis";
import { outline } from "./courseOutline";
import "./smart.css";

type Props = {
  data: Library;
  course?: string;
  save: (data: Library, files: Payload[]) => Promise<void>;
  done: (id: string) => void;
};
async function gather(entries: FileSystemEntry[]): Promise<File[]> {
  const files: File[] = [];
  async function visit(e: FileSystemEntry) {
    if (e.isFile)
      files.push(
        await new Promise<File>((ok, no) =>
          (e as FileSystemFileEntry).file(ok, no),
        ),
      );
    else {
      const reader = (e as FileSystemDirectoryEntry).createReader();
      for (;;) {
        const batch = await new Promise<FileSystemEntry[]>((ok, no) =>
          reader.readEntries(ok, no),
        );
        if (!batch.length) break;
        for (const child of batch) await visit(child);
      }
    }
  }
  for (const e of entries) await visit(e);
  return files;
}
export default function SmartImport({ data, course, save, done }: Props) {
  const active = data.courses.filter((c) => !c.archived);
  const [rows, set] = useState<Draft[]>([]),
    [busy, lock] = useState(false),
    [msg, say] = useState("");
  const [url, link] = useState(""),
    [text, type] = useState("");
  const target = course ?? active[0]?.id ?? "";
  async function run(fn: () => Promise<void>) {
    if (busy) return;
    lock(true);
    say("");
    try {
      await fn();
    } catch (e) {
      say(
        e instanceof Error && e.message.length < 240
          ? e.message
          : "Chưa thể tạo bản nháp. Kiểm tra dữ liệu hoặc chia nhỏ tài liệu.",
      );
    } finally {
      lock(false);
    }
  }
  function add(batch: Draft[]) {
    const all = [...rows];
    for (const r of batch) {
      if (
        all.some(
          (d) =>
            d.target === r.target &&
            (r.file ? r.file.hash === d.file?.hash : r.url === d.url),
        )
      )
        r.selected = false;
      if (!r.target) r.create = true;
      all.push(r);
    }
    set(all);
  }
  async function load(files: File[]) {
    const batch: Draft[] = [],
      errors: string[] = [];
    let total = 0;
    for (const f of files) {
      if (total + f.size > 256 * 1024 * 1024) {
        errors.push(f.name + " vượt 256 MiB mỗi đợt");
        continue;
      }
      try {
        batch.push(await fromFile(data, target, f));
        total += f.size;
      } catch (e) {
        errors.push(f.name + " · " + String(e));
      }
    }
    add(batch);
    say(errors.join("\n"));
  }
  function change(r: Draft, patch: Partial<Draft>) {
    set(rows.map((d) => (d === r ? { ...r, ...patch } : d)));
  }
  return (
    <section className="smart stack">
      <div>
        <h2>Nhập học liệu</h2>
        <p>
          Đọc trên máy. Chỉ lưu sau khi bạn duyệt môn, thứ tự và nguồn trích.
        </p>
      </div>
      <fieldset className="stack" disabled={busy}>
        <div
          className="tile stack drop"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            const entries = Array.from(e.dataTransfer.items)
              .map((x) => x.webkitGetAsEntry?.())
              .filter((x): x is FileSystemEntry => !!x);
            const files = Array.from(e.dataTransfer.files);
            void run(async () =>
              load(entries.length ? await gather(entries) : files),
            );
          }}
        >
          <strong>Thả tệp hoặc thư mục vào đây</strong>
          <div className="igrid">
            {["Chọn tệp", "Chọn thư mục"].map((label, i) => (
              <label key={label}>
                {label}
                <input
                  type="file"
                  multiple
                  {...(i ? { webkitdirectory: "" } : {})}
                  onChange={(e) => {
                    const f = Array.from(e.target.files ?? []);
                    e.target.value = "";
                    void run(() => load(f));
                  }}
                />
              </label>
            ))}
          </div>
          <small>
            PDF, DOCX, PPTX, ảnh và mã nguồn · Tối đa 64 MiB/tệp. Bản quét cần
            OCR hoặc đoạn trích.
          </small>
        </div>
        <details className="tile">
          <summary>Website hoặc YouTube</summary>
          <div className="stack">
            <label>
              Đường dẫn gốc
              <input
                type="url"
                placeholder="https://"
                value={url}
                onChange={(e) => link(e.target.value)}
              />
            </label>
            <label>
              Đoạn trích hoặc lời thoại được phép sử dụng
              <textarea
                placeholder="01:20 Nội dung hoặc # Tên mục"
                value={text}
                onChange={(e) => type(e.target.value)}
              />
            </label>
            <button
              className="outline"
              onClick={() =>
                run(async () => {
                  const r = draft(
                    data,
                    target,
                    url,
                    url.trim(),
                    transcript(text),
                  );
                  r.title =
                    text.trim().split("\n")[0].slice(0, 120) ||
                    new URL(url).hostname;
                  add([r]);
                  type("");
                  link("");
                })
              }
            >
              Thêm vào bản nháp
            </button>
          </div>
        </details>
        {rows.map((r, i) => {
          const dest = active.find((c) => c.id === r.target);
          const dup =
            !r.create &&
            (data.docs.some(
              (d) =>
                d.course === r.target &&
                !d.index?.stale &&
                (r.file ? d.hash === r.file.hash : d.url === r.url),
            ) ||
              rows
                .slice(0, i)
                .some(
                  (d) =>
                    !d.create &&
                    d.target === r.target &&
                    (r.file ? d.file?.hash === r.file.hash : d.url === r.url),
                ));
          const seg = r.segments[r.position];
          return (
            <article className="tile stack" key={r.id}>
              <div className="tools">
                <label>
                  <input
                    type="checkbox"
                    checked={r.selected}
                    onChange={(e) => change(r, { selected: e.target.checked })}
                  />{" "}
                  {i + 1}. {r.name}
                </label>
                <button
                  disabled={!i}
                  onClick={() => set(reorder(rows, r.id, -1))}
                >
                  Lên
                </button>
                <button
                  disabled={i === rows.length - 1}
                  onClick={() => set(reorder(rows, r.id, 1))}
                >
                  Xuống
                </button>
                <button onClick={() => set(rows.filter((d) => d !== r))}>
                  Bỏ
                </button>
              </div>
              {dup && (
                <strong>
                  Nguồn trùng · Bỏ một bản hoặc dùng chung tệp ở môn khác.
                </strong>
              )}
              {r.code && dest && dest.code !== r.code && !r.create && (
                <strong>
                  Có thể sai môn · Gợi ý {r.code}. Giữ môn hiện tại hoặc đổi bên
                  dưới.
                </strong>
              )}
              <p>
                {r.reasons.join(" ")} {r.warning}
              </p>
              <div className="igrid">
                <label>
                  Môn nhận
                  <select
                    value={r.create ? "new" : r.target}
                    onChange={(e) =>
                      change(r, {
                        create: e.target.value === "new",
                        target: e.target.value,
                        replace: "",
                      })
                    }
                  >
                    {active.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.code} · {c.name} · {c.term}
                      </option>
                    ))}
                    <option value="new">Tạo môn mới</option>
                  </select>
                </label>
                {(
                  [
                    ...(r.create ? (["newCode", "courseName"] as const) : []),
                    "kind",
                    "lecturer",
                    "term",
                    "chapter",
                    "title",
                  ] as const
                ).map((k) => (
                  <label key={k}>
                    {
                      {
                        newCode: "Mã môn",
                        courseName: "Tên môn",
                        kind: "Loại",
                        lecturer: "Giảng viên",
                        term: "Học kỳ",
                        chapter: "Chương",
                        title: "Tên bài / tài liệu",
                      }[k]
                    }
                    <input
                      maxLength={180}
                      value={r[k]}
                      placeholder="Chưa xác định"
                      onChange={(e) => change(r, { [k]: e.target.value })}
                    />
                  </label>
                ))}
                {!r.create && (
                  <label>
                    Phiên bản
                    <select
                      value={r.replace}
                      onChange={(e) => change(r, { replace: e.target.value })}
                    >
                      <option value="">Nguồn mới</option>
                      {data.docs
                        .filter(
                          (d) =>
                            d.course === r.target && d.index && !d.index.stale,
                        )
                        .map((d) => (
                          <option key={d.id} value={d.id}>
                            Thay và giữ bản cũ · {d.title}
                          </option>
                        ))}
                    </select>
                  </label>
                )}
              </div>
              {seg ? (
                <>
                  <label>
                    Vị trí trích dẫn
                    <select
                      value={r.position}
                      onChange={(e) =>
                        change(r, { position: +e.target.value, body: "" })
                      }
                    >
                      {r.segments.map((s, n) => (
                        <option key={n} value={n}>
                          {s.page
                            ? "Trang " + s.page
                            : s.slide
                              ? "Slide " + s.slide
                              : s.seconds !== undefined
                                ? s.seconds + " giây"
                                : s.section || "Đoạn " + (n + 1)}
                        </option>
                      ))}
                    </select>
                  </label>
                  <blockquote>{seg.text.slice(0, 1800)}</blockquote>
                </>
              ) : (
                <strong>
                  Thiếu nội dung · Bổ sung trích đoạn hoặc bỏ và chọn nguồn
                  khác.
                </strong>
              )}
              <details>
                <summary>Bổ sung hoặc thay văn bản trích</summary>
                <label>
                  Văn bản có quyền sử dụng
                  <textarea
                    placeholder="[Trang 2] Nội dung hoặc 01:20 Lời thoại"
                    onChange={(e) => {
                      change(r, {
                        ...supplement(r, e.target.value),
                        selected: r.selected,
                        body: "",
                      });
                    }}
                  />
                </label>
              </details>
              <label>
                <input
                  type="checkbox"
                  checked={r.lesson}
                  onChange={(e) => change(r, { lesson: e.target.checked })}
                />{" "}
                Tạo bài kèm nguồn
              </label>
              {r.lesson && (
                <label>
                  Nội dung trước đoạn trích
                  <textarea
                    value={r.body}
                    onChange={(e) => change(r, { body: e.target.value })}
                  />
                </label>
              )}
            </article>
          );
        })}
        {!!rows.length && (
          <div className="tile stack">
            <p>
              AI trên máy chỉ đọc các đoạn đang chọn. Hãy kiểm tra đề xuất trước
              khi lưu. Bản cũ được giữ và đánh dấu cần xem lại.
            </p>
            <button
              className="outline"
              onClick={() => run(async () => set(await outline(rows)))}
            >
              Cho phép AI trên máy đề xuất lộ trình và viết lại bản nháp
            </button>
            <button
              className="primary"
              onClick={() =>
                run(async () => {
                  const result = review(data, rows);
                  await save(result.data, result.files);
                  done(result.first);
                })
              }
            >
              Xác nhận và lưu {rows.filter((r) => r.selected).length} nguồn
            </button>
          </div>
        )}
      </fieldset>
      {busy && <p role="status">Đang xử lý trên máy…</p>}
      {msg && <p role="alert">{msg}</p>}
    </section>
  );
}
