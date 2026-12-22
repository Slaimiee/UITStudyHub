import { useMemo, useState } from "react";
import { uid, type Course, type Library } from "./study";
import {
  begin,
  score,
  weaknesses,
  studioSchema,
  type Paper,
  type Exercise,
  type Attempt,
} from "./paper";
import {
  arithmeticConflict,
  extractPaper,
  frequency,
  type Seed,
} from "./paperExtract";
import { generateExercise } from "./tutor";
import PaperAttempt from "./PaperAttempt";
import { saveFile } from "./files";
import "./smart.css";
type Props = {
  course: Course;
  data: Library;
  update: (c: Course) => void;
  open: (id: string, page?: number, time?: number, position?: number) => void;
  read: (id: string) => void;
  upload: () => void;
};
const formats = ["Trắc nghiệm", "Tự luận", "Thực hành", "Mã nguồn", "Bài tính"];
function fromSeed(s: Seed, refs: string[]): Exercise {
  return {
    ...s,
    refs,
    origin: "Trích nguyên bản",
    hint1: "Xác định dữ kiện và đại lượng cần tìm.",
    hint2: "Xem lại " + s.topic + " và thử với một ví dụ nhỏ.",
    criteria: ["Kết quả chính xác", "Giải thích các bước"],
    weight: 1,
    minutes: 5,
    starter: "",
    solution: "",
  };
}
export default function Studio({
  course,
  data,
  update,
  open,
  upload,
  read,
}: Props) {
  const studio = course.studio ?? { papers: [], runs: [] };
  const docs = data.docs.filter(
    (d) => d.course === course.id && d.index && !d.index.stale,
  );
  const [source, choose] = useState(""),
    [keys, confirmKeys] = useState<string[]>([]),
    [draft, set] = useState<Paper>(),
    [current, show] = useState(""),
    [msg, say] = useState(""),
    [busy, lock] = useState(false),
    [level, adjust] = useState("Cơ bản"),
    [format, select] = useState(formats[0]),
    [position, locate] = useState(0);
  const doc =
    docs.find((d) => d.id === source) ??
    docs.find((d) => d.index?.kind !== "Đáp án");
  const stats = useMemo(
    () => frequency(data.docs.filter((d) => d.course === course.id)),
    [data.docs, course.id],
  );
  const run = studio.runs.find((r) => r.id === current),
    paper = studio.papers.find((p) => p.id === run?.paper);
  const weak = weaknesses(studio);
  function view(id: string, n: number) {
    const seg = data.docs.find((d) => d.id === id)?.index?.segments[n];
    if (seg) open(id, seg.page ?? seg.slide, seg.seconds, n);
  }
  function saveRun(a: Attempt) {
    const exists = studio.runs.some((r) => r.id === a.id);
    update({
      ...course,
      studio: {
        ...studio,
        runs: exists
          ? studio.runs.map((r) => (r.id === a.id ? a : r))
          : [...studio.runs, a],
      },
    });
    show(a.id);
  }
  function edit(
    items: Exercise[],
    title: string,
    previous?: string,
    minutes = 60,
  ) {
    set({ id: uid(), title: title.slice(0, 350), minutes, items, previous });
    say("");
  }
  function add(items: Exercise[]) {
    if (!items.length) {
      say(
        "Chưa nhận diện được câu đánh số. Hãy bổ sung văn bản dạng Câu 1 hoặc chọn một đoạn để AI tạo câu.",
      );
      return;
    }
    if (!draft) edit(items, doc?.title ?? "Đề luyện");
    else set({ ...draft, items: [...draft.items, ...items] });
  }
  function patch(i: number, fields: Partial<Exercise>) {
    if (draft)
      set({
        ...draft,
        items: draft.items.map((x, n) => (n === i ? { ...x, ...fields } : x)),
      });
  }
  async function generate(
    mode: "Giải" | "Biến thể" | "Tạo mới",
    q: Exercise,
    i: number,
  ) {
    lock(true);
    say("");
    try {
      const context = docs.find((d) => d.id === q.source)?.index?.segments[
        q.position
      ]?.text;
      if (!context) throw Error("Nguồn đã đổi. Hãy kiểm tra bản mới.");
      if (mode === "Giải" && q.status === "Mâu thuẫn")
        throw Error("Cần đối chiếu các nguồn mâu thuẫn trước khi giải.");
      const result = await generateExercise(
        q,
        mode,
        level,
        mode === "Giải" ? q.format : format,
        context.slice(0, 2900),
      );
      const issue = arithmeticConflict(result);
      const model = "AI cục bộ · tutor-v1";
      if (mode === "Giải") {
        const keep = ["Chính thức", "Đã kiểm chứng"].includes(q.status);
        const given = /^[A-J]$/.test(result.answer)
          ? (q.options[result.answer.charCodeAt(0) - 65] ?? result.answer)
          : result.answer;
        const conflict =
          keep && given.trim().toLowerCase() !== q.answer.trim().toLowerCase();
        patch(i, {
          ...result,
          model,
          prompt: q.prompt,
          options: q.options,
          status:
            issue || conflict
              ? "Mâu thuẫn"
              : keep
                ? q.status
                : "AI chưa kiểm chứng",
          answer: keep ? q.answer : result.answer,
          evidence: issue
            ? q.evidence + " · " + issue
            : keep
              ? q.evidence + " · AI đề xuất " + result.answer
              : "AI chưa kiểm chứng",
        });
      } else
        add([
          {
            ...q,
            ...result,
            model,
            format,
            origin: mode === "Tạo mới" ? "AI tự tạo" : "AI biến thể",
            code: "AI " + ((draft?.items.length ?? 0) + 1),
            status: issue ? "Mâu thuẫn" : "AI chưa kiểm chứng",
            evidence: issue || "AI cục bộ · kiểm tra lại với nguồn",
            level,
            refs: [],
          },
        ]);
    } catch (e) {
      say(String(e));
    } finally {
      lock(false);
    }
  }
  function store() {
    if (!draft) return;
    try {
      const next = studioSchema.parse({
        ...studio,
        papers: [...studio.papers, { ...draft, created: Date.now() }],
      });
      update({ ...course, studio: next });
      set(undefined);
      say("Đã lưu vào môn. Có thể luyện lại không cần AI.");
    } catch {
      say("Kiểm tra tên đề, thời lượng, trọng số và nội dung câu hỏi.");
    }
  }
  if (run && paper)
    return (
      <PaperAttempt
        key={run.id}
        paper={paper}
        run={run}
        save={saveRun}
        open={view}
        back={() => show("")}
      />
    );
  return (
    <section className="smart stack">
      <div>
        <h1>Kho đề và AI</h1>
        <p>
          {course.code} · {studio.papers.length} bộ đã lưu ·{" "}
          {studio.runs.length} lượt · 0 USD phí API
        </p>
      </div>
      <details className="tile">
        <summary>Thư viện học liệu đã lưu</summary>
        <p>
          Bài học và thẻ tự kiểm nằm trong sổ của môn. Tệp âm thanh và sơ đồ
          dùng bản đã tải về khi ngoại tuyến.
        </p>
        {data.notes.map((n) => (
          <button className="outline" key={n.id} onClick={() => read(n.id)}>
            {n.title} · {n.cards.length} thẻ
          </button>
        ))}
        {data.docs
          .filter(
            (d) =>
              ["Âm thanh", "Ảnh", "Video"].includes(d.type) ||
              d.index?.kind === "Mindmap",
          )
          .map((d) => (
            <button className="outline" key={d.id} onClick={() => open(d.id)}>
              {d.type} · {d.title}
            </button>
          ))}
      </details>
      {weak.length > 0 && (
        <div className="tile stack">
          <h2>Ưu tiên ôn lại</h2>
          <p>{[...new Set(weak.map((q) => q.topic))].join(" → ")}</p>
          <button
            disabled={!!draft}
            onClick={() => edit(weak, "Luyện lại lỗi sai")}
          >
            Tạo đề từ {weak.length} câu cần ôn
          </button>
        </div>
      )}
      <fieldset disabled={busy} className="tile stack">
        <div className="tools">
          <h2>Tạo đề từ nguồn</h2>
          <button className="outline" disabled={!!draft} onClick={upload}>
            Nhập học liệu
          </button>
        </div>
        {!docs.length ? (
          <p>
            Nhập đề có văn bản, ví dụ “Câu 1. Tính 2 + 3”. Bản quét cần bổ sung
            đoạn trích.
          </p>
        ) : (
          <>
            <label>
              Tài liệu gốc
              <select
                value={doc?.id ?? ""}
                onChange={(e) => {
                  choose(e.target.value);
                  confirmKeys([]);
                  locate(0);
                }}
              >
                {!doc && <option value="">Chọn nguồn</option>}
                {docs.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.title} · {d.index!.kind}
                  </option>
                ))}
              </select>
            </label>
            {docs
              .filter((d) => d.index!.kind === "Đáp án" && d !== doc)
              .map((k) => (
                <label key={k.id}>
                  <input
                    type="checkbox"
                    checked={keys.includes(k.id)}
                    onChange={(e) =>
                      confirmKeys(
                        e.target.checked
                          ? [...keys, k.id]
                          : keys.filter((id) => id !== k.id),
                      )
                    }
                  />{" "}
                  Xác nhận đáp án chính thức của đề này · {k.title}
                </label>
              ))}
            <button
              className="primary"
              disabled={!doc}
              onClick={() =>
                doc &&
                add(
                  extractPaper(
                    doc,
                    docs.filter((k) => keys.includes(k.id)),
                  )
                    .filter((q) => q.prompt.trim())
                    .map((q) => fromSeed(q, keys)),
                )
              }
            >
              Trích câu hỏi gốc
            </button>
            <details>
              <summary>Tần suất theo đề và học kỳ</summary>
              <p>
                Chỉ đếm đề có câu nhận diện được. Dạng từng gặp không xác nhận
                phạm vi thi sắp tới.
              </p>
              {!stats.length && <p>Chưa có nguồn phân loại Đề thi phù hợp.</p>}
              {stats.map((s, i) => (
                <div key={i}>
                  <strong>
                    {s.term} · {s.kind} · {s.topic} · {s.count}/{s.total} đề
                  </strong>
                  {s.evidence.map((q, n) => (
                    <button key={n} onClick={() => view(q.source, q.position)}>
                      {docs.find((d) => d.id === q.source)?.title} · {q.code}
                    </button>
                  ))}
                </div>
              ))}
            </details>
            <div className="igrid">
              <label>
                Dạng câu AI
                <select value={format} onChange={(e) => select(e.target.value)}>
                  {formats.map((f) => (
                    <option key={f}>{f}</option>
                  ))}
                </select>
              </label>
              <label>
                Độ khó
                <select value={level} onChange={(e) => adjust(e.target.value)}>
                  {["Cơ bản", "Vận dụng", "Nâng cao"].map((f) => (
                    <option key={f}>{f}</option>
                  ))}
                </select>
              </label>
            </div>
            <small>
              Chỉ dùng mô hình trên máy khi bạn bấm nút AI. Cần kiểm tra lại đáp
              án.
            </small>
            {doc && (
              <div className="tools">
                <select
                  aria-label="Đoạn làm căn cứ"
                  value={position}
                  onChange={(e) => locate(+e.target.value)}
                >
                  {doc.index!.segments.map((s, i) => (
                    <option key={i} value={i}>
                      {i + 1} · {s.text.slice(0, 45)}
                    </option>
                  ))}
                </select>
                <button
                  className="outline"
                  onClick={() =>
                    generate(
                      "Tạo mới",
                      fromSeed(
                        {
                          source: doc.id,
                          position,
                          code: "",
                          topic: doc.title,
                          format,
                          prompt: "",
                          answer: "",
                          options: [],
                          status: "Chưa có",
                          evidence: "",
                        },
                        [],
                      ),
                      -1,
                    )
                  }
                >
                  AI tạo câu mới
                </button>
              </div>
            )}
          </>
        )}
      </fieldset>
      {busy && <p role="status">AI đang xử lý trên máy…</p>}
      {msg && <p role="status">{msg}</p>}
      {draft && (
        <fieldset disabled={busy} className="stack">
          <h2>Bản nháp · {draft.items.length} câu</h2>
          <div className="igrid">
            <label>
              Tên bộ đề
              <input
                value={draft.title}
                onChange={(e) => set({ ...draft, title: e.target.value })}
              />
            </label>
            <label>
              Thời gian (phút)
              <input
                type="number"
                min="1"
                value={draft.minutes}
                onChange={(e) => set({ ...draft, minutes: +e.target.value })}
              />
            </label>
          </div>
          {draft.items.map((q, i) => (
            <article key={i} className="tile stack">
              <strong>
                {q.code} · {q.origin} · {q.format} · {q.topic}
              </strong>
              <p>{q.prompt}</p>
              {q.options.map((o, n) => (
                <div key={n}>
                  {String.fromCharCode(65 + n)}. {o}
                </div>
              ))}
              <p>
                {q.status}{" "}
                {q.status === "Mâu thuẫn"
                  ? "· Cần kiểm tra, sẽ không chấm tự động."
                  : q.status === "Chưa có"
                    ? "· Cần bổ sung đáp án."
                    : ""}
              </p>
              <details>
                <summary>Đối chiếu và sửa</summary>
                <div className="stack">
                  <p>{q.evidence}</p>
                  {(
                    [
                      "prompt",
                      "answer",
                      "solution",
                      "hint1",
                      "hint2",
                      "starter",
                    ] as const
                  ).map((k) => (
                    <label key={k}>
                      {
                        {
                          prompt: "Đề",
                          answer: "Kết quả",
                          solution: "Lời giải",
                          hint1: "Gợi ý 1",
                          hint2: "Gợi ý 2",
                          starter: "Tệp khởi đầu",
                        }[k]
                      }
                      <textarea
                        value={q[k]}
                        onChange={(e) =>
                          patch(i, {
                            [k]: e.target.value,
                            ...(k === "prompt"
                              ? {
                                  origin: "Tự biên",
                                  status: "Người học sửa",
                                  answer: "",
                                  evidence: "Cần kiểm tra lại",
                                }
                              : k === "answer"
                                ? {
                                    status: "Người học sửa",
                                    evidence: "Đáp án do người học sửa",
                                  }
                                : {}),
                          })
                        }
                      />
                    </label>
                  ))}
                  <label>
                    Tiêu chí, mỗi dòng một mục
                    <textarea
                      value={q.criteria.join("\n")}
                      onChange={(e) =>
                        patch(i, { criteria: e.target.value.split("\n") })
                      }
                    />
                  </label>
                  <label>
                    Phương pháp đối chiếu
                    <input
                      value={q.evidence}
                      onChange={(e) =>
                        patch(i, {
                          evidence: e.target.value,
                          status: "Người học sửa",
                        })
                      }
                    />
                  </label>
                  <button
                    disabled={
                      !q.answer ||
                      !q.evidence.trim() ||
                      q.status === "Mâu thuẫn" ||
                      q.evidence === "AI chưa kiểm chứng"
                    }
                    onClick={() =>
                      patch(i, {
                        status: "Đã kiểm chứng",
                        evidence: "Người học xác nhận · " + q.evidence,
                      })
                    }
                  >
                    Xác nhận đã kiểm chứng
                  </button>
                  <button onClick={() => patch(i, { status: "Mâu thuẫn" })}>
                    Báo sai
                  </button>
                </div>
              </details>
              <div className="igrid">
                <label>
                  Trọng số
                  <input
                    type="number"
                    min=".25"
                    step=".25"
                    value={q.weight}
                    onChange={(e) => patch(i, { weight: +e.target.value })}
                  />
                </label>
                <label>
                  Phút dự kiến
                  <input
                    type="number"
                    value={q.minutes}
                    onChange={(e) => patch(i, { minutes: +e.target.value })}
                  />
                </label>
              </div>
              <div className="tools">
                <button
                  className="outline"
                  onClick={() => generate("Giải", q, i)}
                >
                  AI giải và gợi ý
                </button>
                <button onClick={() => generate("Biến thể", q, i)}>
                  AI tạo biến thể
                </button>
                <button
                  onClick={() =>
                    set({
                      ...draft,
                      items: draft.items.filter((_, j) => j !== i),
                    })
                  }
                >
                  Bỏ câu
                </button>
              </div>
            </article>
          ))}
          <div className="tools">
            <button
              className="primary"
              disabled={!draft.items.length}
              onClick={store}
            >
              Lưu vào môn
            </button>
            <button onClick={() => set(undefined)}>Hủy bản nháp</button>
          </div>
        </fieldset>
      )}
      <h2>Đề đã lưu</h2>
      {studio.papers
        .slice()
        .reverse()
        .map((p) => (
          <article className="tile stack" key={p.id}>
            <h3>{p.title}</h3>
            <p>
              {p.items.length} câu · {p.minutes} phút ·{" "}
              {new Date(p.created ?? 0).toLocaleString("vi-VN")}
            </p>
            {p.items.some((q) =>
              [q.source, ...(q.refs ?? [])].some(
                (id) => !docs.find((d) => d.id === id),
              ),
            ) && <strong>Nguồn cũ · Cần đối chiếu lại</strong>}
            <div className="tools">
              <button
                className="primary"
                onClick={() => saveRun(begin(p, false))}
              >
                Luyện tập ngay
              </button>
              <button
                className="outline"
                onClick={() => saveRun(begin(p, true))}
              >
                Thi thử
              </button>
              <button
                disabled={!!draft}
                onClick={() => edit(p.items, p.title, p.id, p.minutes)}
              >
                Sửa thành bản mới
              </button>
              <button
                onClick={() =>
                  saveFile(
                    new Blob(
                      [
                        JSON.stringify({
                          paper: p,
                          runs: studio.runs.filter((a) => a.paper === p.id),
                          sources: data.docs.filter((d) =>
                            p.items.some(
                              (q) =>
                                q.source === d.id || q.refs?.includes(d.id),
                            ),
                          ),
                        }),
                      ],
                      { type: "application/json" },
                    ),
                    "de.json",
                  )
                }
              >
                Xuất đề và lịch sử
              </button>
            </div>
            {studio.runs
              .filter((r) => r.paper === p.id)
              .reverse()
              .map((a) => (
                <button
                  key={a.id}
                  className="outline"
                  onClick={() => show(a.id)}
                >
                  {a.submitted
                    ? "Xem lại · " + (score(a, p) ?? "Chờ đối chiếu")
                    : "Tiếp tục làm"}{" "}
                  ·{" "}
                  {new Date(
                    a.submitted || a.started || p.created || 0,
                  ).toLocaleString("vi-VN")}
                </button>
              ))}
          </article>
        ))}
    </section>
  );
}
