import { PdfTextCache } from "./pdfTextCache";
import { useEffect, useMemo, useRef, useState } from "react";
import { local, prepare } from "./files";
import type { Library, Lesson } from "./study";
import {
  localModel,
  rank,
  currentCitations,
  rankWithFallback,
  unsafe,
  localBudget,
  maxPages,
  type Citation,
  indexedPassages,
  locationLabel,
  type Passage,
} from "./knowledge";
import "./knowledge.css";

let used = 0;
type Props = {
  data: Library;
  openLesson: (note: Lesson) => void;
  openSource: (
    id: string,
    page?: number,
    seconds?: number,
    position?: number,
  ) => void;
};
export function KnowledgePanel({ data, openLesson, openSource }: Props) {
  const courses = data.courses.filter((c) => !c.archived);
  const [course, choose] = useState(courses[0]?.id ?? "");
  const [selected, select] = useState<string[]>([]);
  const [question, ask] = useState("");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [hits, show] = useState<Citation[]>([]);
  const [consent, opt] = useState(false);
  const [ready, setReady] = useState(false);
  const job = useRef(0);
  const pdfText = useMemo(() => new PdfTextCache(), [course, data.docs]);
  const visible = currentCitations(hits, data, course, selected);
  const current = courses.find((c) => c.id === course);
  const notes = data.notes.filter((n) =>
    current?.chapters.some((h) => h.id === n.chapter),
  );
  const docs = data.docs.filter((d) => current && d.course === course);
  const pdfs = docs.filter((d) => d.index || (d.type === "PDF" && d.hash));
  const notebook = docs.find(
    (d) =>
      d.type === "Liên kết" &&
      ["notebooklm.google.com", "notebooklm.google"].includes(
        new URL(d.url).hostname,
      ),
  );
  const sources = [
    ...notes.map((n) => ({ key: "n:" + n.id, title: n.title, type: "Bài" })),
    ...pdfs.map((d) => ({
      key: "p:" + d.id,
      title: d.title,
      type: d.index?.stale ? "Cần xem lại" : d.type,
    })),
  ];
  function reset() {
    job.current++;
    show([]);
    setStatus("");
    setBusy(false);
  }
  useEffect(() => {
    reset();
  }, [data.notes, data.docs, data.courses]);
  useEffect(() => {
    let alive = true;
    const model = localModel();
    if (model)
      void model
        .availability()
        .then((s) => {
          if (alive) setReady(s === "available");
        })
        .catch(() => {});
    return () => {
      alive = false;
      job.current++;
    };
  }, []);
  async function search() {
    reset();
    const id = job.current;
    const query = question.trim();
    if (!query || unsafe(query)) {
      setStatus(
        "Hãy nhập câu hỏi học tập, không kèm liên kết hoặc lệnh điều khiển.",
      );
      return;
    }
    setBusy(true);
    try {
      const input: Passage[] = notes
        .filter((n) => selected.includes("n:" + n.id))
        .map((n) => ({ kind: "note", id: n.id, title: n.title, text: n.body }));
      let pages = 0,
        empty = 0;
      for (const doc of pdfs.filter((d) => selected.includes("p:" + d.id))) {
        if (doc.index) {
          input.push(...indexedPassages(doc));
          continue;
        }
        const blob = await local.read(doc.hash);
        if ((await prepare(blob, doc.name)).hash !== doc.hash) throw Error();
        if (id !== job.current) return;
        const texts = await pdfText.read(
          doc.hash,
          maxPages - pages,
          async (remaining) => {
            const pdf = await import("pdfjs-dist");
            pdf.GlobalWorkerOptions.workerSrc = (
              await import("pdfjs-dist/build/pdf.worker.min.mjs?url")
            ).default;
            const task = pdf.getDocument({ data: await blob.arrayBuffer() });
            try {
              const file = await task.promise;
              if (file.numPages > remaining) return;
              const result: string[] = [];
              for (let page = 1; page <= file.numPages; page++) {
                if (id !== job.current) return;
                setStatus(
                  "Đang đọc " +
                    doc.title +
                    " · trang " +
                    page +
                    "/" +
                    file.numPages,
                );
                const sheet = await file.getPage(page);
                try {
                  result.push(
                    (await sheet.getTextContent()).items
                      .map((i) => ("str" in i ? i.str : ""))
                      .join(" ")
                      .trim(),
                  );
                } finally {
                  sheet.cleanup();
                }
              }
              return id === job.current ? result : undefined;
            } finally {
              await task.destroy();
            }
          },
        );
        if (id !== job.current) return;
        if (!texts) {
          setStatus(
            "Vượt giới hạn 300 trang mỗi lượt. Hãy chọn ít tài liệu hơn.",
          );
          return;
        }
        for (const [index, text] of texts.entries()) {
          if (!text) empty++;
          input.push({
            kind: "pdf",
            id: doc.id,
            hash: doc.hash,
            page: index + 1,
            title: doc.title,
            text,
          });
        }
        pages += texts.length;
      }
      if (id !== job.current) return;
      const ranked = rank(query, input);
      const blocked = input.filter((s) => unsafe(s.text)).length;
      let result = ranked,
        mode = "Tìm theo từ khóa.";
      if (ranked.length && consent && ready && used < localBudget) {
        const attempt = used++;
        setStatus("Đang xếp hạng trên thiết bị…");
        const ordered = await rankWithFallback(query, ranked, consent, attempt);
        if (id !== job.current) return;
        result = ordered.result;
        if (ordered.reordered) {
          mode = "AI trên máy đã sắp thứ tự đoạn trích.";
        } else
          mode = "AI không trả về thứ tự hợp lệ. Đang dùng kết quả từ khóa.";
      }
      show(result);
      setStatus(
        [
          result.length
            ? mode
            : "Chưa đủ căn cứ trong nguồn đã chọn. Thử từ khóa cụ thể hơn.",
          blocked
            ? "Đã bỏ qua " +
              blocked +
              " phần có liên kết hoặc chỉ dẫn không an toàn."
            : "",
          empty ? empty + " trang không có lớp chữ." : "",
        ]
          .filter(Boolean)
          .join(" "),
      );
    } catch {
      if (id === job.current)
        setStatus(
          "Không xác minh được tài liệu. Hãy kiểm tra tệp gốc hoặc bỏ chọn tệp lỗi.",
        );
    } finally {
      if (id === job.current) setBusy(false);
    }
  }
  return (
    <section className="knowledge stack">
      <h1>Hỏi theo nguồn</h1>
      <p>
        Trích nguyên văn từ ghi chú và tài liệu đã chọn. Hãy đối chiếu nguồn khi
        các đoạn trả lời khác nhau.
      </p>
      {!courses.length ? (
        <p>Hãy thêm môn và bài học trước khi tra cứu.</p>
      ) : (
        <>
          <form
            className="tile stack"
            onSubmit={(e) => {
              e.preventDefault();
              if (!busy) void search();
            }}
          >
            <label>
              Môn học
              <select
                disabled={busy}
                value={course}
                onChange={(e) => {
                  choose(e.target.value);
                  select([]);
                  reset();
                }}
              >
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} · {c.name} · {c.term}
                  </option>
                ))}
              </select>
            </label>
            {notebook ? (
              <a href={notebook.url} target="_blank" rel="noopener noreferrer">
                Mở NotebookLM của môn ↗
              </a>
            ) : (
              <small>
                Muốn có lối tắt NotebookLM? Lưu liên kết notebook trong thư viện
                của môn. Không tự gửi tài liệu.
              </small>
            )}
            <fieldset disabled={busy}>
              <legend>Nguồn đã chọn · {selected.length}</legend>
              {!sources.length && (
                <p>Chưa có ghi chú hoặc tài liệu cho môn này.</p>
              )}
              {sources.map((s) => (
                <label className="kb-choice" key={s.key}>
                  <input
                    type="checkbox"
                    checked={selected.includes(s.key)}
                    onChange={(e) => {
                      reset();
                      select(
                        e.target.checked
                          ? [...selected, s.key]
                          : selected.filter((k) => k !== s.key),
                      );
                    }}
                  />
                  {s.type} · {s.title}
                </label>
              ))}
            </fieldset>
            <label>
              Câu hỏi hoặc từ khóa
              <input
                type="search"
                disabled={busy}
                value={question}
                maxLength={300}
                required
                placeholder="Ví dụ: HAVING lọc gì?"
                onChange={(e) => {
                  ask(e.target.value);
                  reset();
                }}
              />
            </label>
            <small>
              Phí API 0 USD · Không dùng dịch vụ AI ngoài. Tối đa {maxPages}{" "}
              trang mỗi lượt.
            </small>
            {ready && used < localBudget ? (
              <label className="kb-choice">
                <input
                  type="checkbox"
                  checked={consent}
                  disabled={busy}
                  onChange={(e) => opt(e.target.checked)}
                />
                Dùng AI có sẵn trên máy để xếp hạng · còn {localBudget - used}{" "}
                lượt trong phiên
              </label>
            ) : (
              <small>
                {ready
                  ? "Hết lượt AI trong phiên."
                  : "Không có mô hình sẵn dùng."}{" "}
                Vẫn tìm được bằng từ khóa.
              </small>
            )}
            {busy ? (
              <button type="button" className="outline" onClick={reset}>
                Dừng
              </button>
            ) : (
              <button
                className="primary"
                disabled={!selected.length || !question.trim()}
              >
                Tra cứu
              </button>
            )}
          </form>
          <p role="status">{status}</p>
          {visible.map((hit, i) => (
            <article className="tile stack" key={i}>
              <h2>
                {i + 1}. {hit.title}
              </h2>
              <blockquote>{hit.quote}</blockquote>
              <div>
                <button
                  className="outline"
                  onClick={() => {
                    if (hit.kind !== "note")
                      openSource(
                        hit.id,
                        hit.page ?? hit.slide,
                        hit.seconds,
                        hit.position,
                      );
                    else {
                      const n = notes.find((n) => n.id === hit.id);
                      if (n && n.body.slice(hit.start, hit.end) === hit.quote)
                        openLesson(n);
                      else reset();
                    }
                  }}
                >
                  {hit.kind === "indexed"
                    ? "Mở nguồn · " + locationLabel(hit)
                    : hit.kind === "pdf"
                      ? "Mở PDF · Trang " + hit.page
                      : "Mở bài · Dòng " +
                        hit.text.slice(0, hit.start).split("\n").length}
                </button>
              </div>
            </article>
          ))}
        </>
      )}
    </section>
  );
}
