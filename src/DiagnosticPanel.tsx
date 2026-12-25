import { subject } from "./subjects";
import { useState, useEffect } from "react";
import type { Course, Library } from "./study";
import {
  stateFor,
  finish,
  sample,
  diagnosticSummary,
  bank,
  stats,
  outcome,
  type DiagnosticItem,
  type DiagnosticState,
} from "./diagnostic";
import "./diagnostic.css";

type Props = {
  course: Course;
  data: Library;
  onChange: (next: DiagnosticState) => void;
  onTopic?: (s: string) => void;
  onLesson: (id: string) => void;
};
const date = (t: number) => new Date(t).toLocaleDateString("vi-VN");
const duration = (seconds: number) =>
  Math.floor(seconds / 60) + " phút " + (seconds % 60) + " giây";
function Clock({ start }: { start: number }) {
  const [now, tick] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => tick(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  return (
    <span role="timer">
      {duration(Math.max(0, Math.floor((now - start) / 1000)))}
    </span>
  );
}
const seconds = (q: DiagnosticItem) => (q.choices.length ? 60 : 120);
export function DiagnosticPanel({
  course,
  data,
  onChange,
  onLesson,
  onTopic,
}: Props) {
  const it = !!course.pack && subject(course) === "database";
  const special = it ? (course.pack?.diagnostic ?? []) : [];
  const state = stateFor(course),
    d = state.draft,
    latest = state.history.at(-1);
  const groups = bank(course, data);
  const summary = diagnosticSummary(course, data);
  const notes = data.notes.filter((n) =>
    course.chapters.some((h) => h.id === n.chapter),
  );
  function link(q: DiagnosticItem) {
    if (onTopic && special.some((t) => t.key === q.key))
      return (
        <button className="outline" onClick={() => onTopic(q.skill)}>
          Ôn · {q.skill}
        </button>
      );
    const note = notes.find((n) => n.id === q.lesson);
    return note ? (
      <button className="outline" onClick={() => onLesson(note.id)}>
        Ôn · {note.title}
      </button>
    ) : (
      <span className="sub">Chưa liên kết bài học</span>
    );
  }
  function feedback(q: DiagnosticItem) {
    const result = outcome(q);
    return (
      <div className="stack diagnosticFeedback">
        <strong>
          {!q.response.trim()
            ? "Chưa thử"
            : result === undefined
              ? "Cần tự đối chiếu"
              : result
                ? "Đúng"
                : "Cần ôn"}
          {q.correct < 0 && q.response.trim() ? " · Tự đánh giá" : ""}
        </strong>
        <span>Bài làm · {q.response || "—"}</span>
        <span>Đáp án · {q.answer}</span>
        {q.explain && <span>{q.explain}</span>}
        <small>{q.source}</small>
        {result === false && link(q)}
      </div>
    );
  }
  function edit(index: number, patch: Partial<DiagnosticItem>) {
    if (!d) return;
    onChange({
      ...state,
      draft: {
        ...d,
        items: d.items.map((q, i) => (i === index ? { ...q, ...patch } : q)),
      },
    });
  }
  const timed =
    d?.items.length === 4 &&
    d.items.every((q) => special.some((t) => t.key === q.key));
  useEffect(() => {
    if (!timed || !d || d.submitted) return;
    const timer = window.setTimeout(
      () => {
        if (d.items.some((q) => q.response))
          onChange({
            ...state,
            draft: { ...d, submitted: d.started + 1500000 },
          });
        else onChange({ ...state, draft: undefined });
      },
      Math.max(0, d.started + 1500000 - Date.now()),
    );
    return () => clearTimeout(timer);
  }, [d, timed, state, onChange]);
  if (d) {
    const answered = d.items.filter((q) => q.response.trim()).length;
    const ungraded = d.items.filter(
      (q) => q.response.trim() && outcome(q) === undefined,
    ).length;
    return (
      <section className="stack diagnostic" aria-label="Chẩn đoán đang làm">
        <div className="tile stack">
          <h2>
            {d.submitted ? "Đối chiếu bài làm" : "Chẩn đoán · " + course.code}
          </h2>
          <div className="tools">
            <strong>
              {answered}/{d.items.length} câu đã thử
            </strong>
            {timed && <span>Giới hạn 25 phút · Tự nộp khi hết giờ</span>}
            {!d.submitted && <Clock start={d.started} />}
          </div>
          <p>
            {d.submitted
              ? "Tự đánh giá câu tự luận theo lời giải để lưu kết quả."
              : "Nháp tự lưu. Câu bỏ qua không tính vào kết quả. Đồng hồ vẫn chạy khi rời trang."}
          </p>
        </div>
        {d.items.map((q, i) => (
          <section key={i} className="tile stack">
            <small>
              Câu {i + 1} · {q.skill} · Gợi ý {seconds(q)} giây
            </small>
            <h3>{q.prompt}</h3>
            {d.submitted ? (
              <>
                {q.scratch && <p>Nháp · {q.scratch}</p>}
                {feedback(q)}
                {q.correct < 0 && q.response.trim() && (
                  <div className="tools">
                    {[true, false].map((v) => (
                      <button
                        key={String(v)}
                        aria-pressed={q.self === v}
                        className={q.self === v ? "primary" : "outline"}
                        onClick={() => edit(i, { self: v })}
                      >
                        {v ? "Mình làm đúng" : "Mình cần ôn"}
                      </button>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <>
                {q.choices.length ? (
                  <fieldset className="stack">
                    <legend>Chọn đáp án</legend>
                    {q.choices.map((choice, k) => (
                      <label className="diagChoice" key={k}>
                        <input
                          type="radio"
                          name={"diag-" + i}
                          checked={q.response === choice}
                          onChange={() => edit(i, { response: choice })}
                        />
                        {choice}
                      </label>
                    ))}
                    <button onClick={() => edit(i, { response: "" })}>
                      Bỏ chọn
                    </button>
                  </fieldset>
                ) : (
                  <label>
                    Trả lời
                    <textarea
                      rows={3}
                      maxLength={4000}
                      value={q.response}
                      onChange={(e) => edit(i, { response: e.target.value })}
                    />
                  </label>
                )}
                <details>
                  <summary>Giấy nháp</summary>
                  <textarea
                    aria-label={"Nháp câu " + (i + 1)}
                    maxLength={4000}
                    value={q.scratch}
                    onChange={(e) => edit(i, { scratch: e.target.value })}
                  />
                </details>
              </>
            )}
          </section>
        ))}
        <div className="tools">
          {d.submitted ? (
            <button
              disabled={ungraded > 0}
              className="primary"
              onClick={() => onChange(finish(state))}
            >
              Lưu kết quả
              {ungraded > 0 ? " · Còn " + ungraded + " câu cần đối chiếu" : ""}
            </button>
          ) : (
            <button
              disabled={!answered}
              className="primary"
              onClick={() =>
                onChange({ ...state, draft: { ...d, submitted: Date.now() } })
              }
            >
              Nộp và xem lời giải
            </button>
          )}
          <button
            className="outline"
            onClick={() => {
              if (confirm("Bỏ lượt chẩn đoán đang làm?"))
                onChange({ ...state, draft: undefined });
            }}
          >
            Bỏ lượt này
          </button>
        </div>
      </section>
    );
  }
  const questions = sample(course, data);
  const skills = [
    ...new Set([
      ...groups.keys(),
      ...(latest?.items.map((q) => q.skill) ?? []),
      ...course.chapters.map((h) => h.name),
    ]),
  ];
  const exam = course.profile?.exams
    .filter((e) => Date.parse(e.date) > Date.now())
    .sort((a, b) => Date.parse(a.date) - Date.parse(b.date))[0];
  const priority =
    state.priority ||
    summary.weak.find((w) => exam?.scope.includes(w)) ||
    summary.weak[0] ||
    skills[0];
  const focus =
    latest?.items.find((q) => q.skill === priority && outcome(q) === false) ??
    groups.get(priority)?.[0];
  const ordered = course.chapters.flatMap((h) =>
    notes.filter((n) => n.chapter === h.id),
  );
  const prerequisite = focus && ordered.findIndex((n) => n.id === focus.lesson);
  const materials = data.docs.filter(
    (doc) =>
      doc.course === course.id && focus?.lesson && doc.lesson === focus.lesson,
  );
  const review =
    latest &&
    Math.min(
      latest.at + (summary.weak.length ? 2 : 7) * 86400000,
      exam ? Date.parse(exam.date) - 86400000 : Infinity,
    );
  return (
    <section className="stack diagnostic" aria-label="Chẩn đoán năng lực">
      <section className="tile stack">
        <h2>Chẩn đoán · {course.code}</h2>
        {it && (
          <button
            className="primary"
            onClick={() =>
              onChange({
                ...state,
                priority: undefined,
                draft: { started: Date.now(), items: special },
              })
            }
          >
            Chẩn đoán IT004 · 4 câu · 25 phút
          </button>
        )}
        {questions.length ? (
          <>
            <p>
              {questions.length} câu · khoảng{" "}
              {Math.ceil(questions.reduce((s, q) => s + seconds(q), 0) / 60)}{" "}
              phút. Lấy mẫu từ thẻ và câu có đáp án của học phần này.
            </p>
            <button
              className="primary"
              onClick={() =>
                onChange({
                  ...state,
                  draft: { started: Date.now(), items: questions },
                })
              }
            >
              {latest ? "Chẩn đoán lại" : "Bắt đầu chẩn đoán"}
            </button>
          </>
        ) : (
          !it && (
            <p>
              Chưa có câu phù hợp. Thêm thẻ vào bài học hoặc câu có đáp án trong
              ngân hàng của môn này.
            </p>
          )
        )}
      </section>
      {latest && (
        <>
          <section className="tile stack">
            <h2>
              {summary.correct}/{summary.attempted} câu đã thử trả lời đúng
            </h2>
            <p>
              Độ khó cá nhân ước tính từ tất cả các lượt đã thử, gồm câu tự đánh
              giá. Từ 3 câu trở lên, dưới 50% đúng là khó, từ 80% là dễ.
            </p>
            {skills.map((skill) => {
              const group = latest.items.filter((q) => q.skill === skill);
              const { attempted, correct } = stats(group);
              const total = stats(
                state.history.flatMap((r) =>
                  r.items.filter((q) => q.skill === skill),
                ),
              );
              const difficulty =
                total.attempted < 3
                  ? "Chưa đủ dữ liệu"
                  : total.correct / total.attempted < 0.5
                    ? "Khó"
                    : total.correct / total.attempted >= 0.8
                      ? "Dễ"
                      : "Vừa";
              const repeated = group.filter(
                (q) =>
                  outcome(q) === false &&
                  state.history
                    .slice(0, -1)
                    .some((r) =>
                      r.items.some(
                        (old) =>
                          old.key === q.key &&
                          old.prompt === q.prompt &&
                          outcome(old) === false,
                      ),
                    ),
              ).length;
              return (
                <div key={skill}>
                  <strong>{skill}</strong> ·{" "}
                  {attempted ? correct + "/" + attempted + " đúng" : "Chưa thử"}
                  {" · " + difficulty}
                  {repeated ? " · " + repeated + " lỗi lặp lại" : ""}
                </div>
              );
            })}
          </section>
          <section className="tile stack">
            <h3>Gợi ý ôn tiếp</h3>
            {exam && (
              <p>
                {exam.kind} · {date(Date.parse(exam.date))}
              </p>
            )}
            <label>
              Ưu tiên luyện
              <select
                value={state.priority ?? ""}
                onChange={(e) =>
                  onChange({ ...state, priority: e.target.value })
                }
              >
                <option value="">Tự động · {priority}</option>
                {skills.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            <p>
              {summary.weak.includes(priority)
                ? "Ôn từng bước và giải thích lại bằng lời của bạn."
                : "Thử tự giải trước khi xem hướng dẫn."}
            </p>
            {prerequisite !== undefined && prerequisite > 0 && (
              <button onClick={() => onLesson(ordered[prerequisite - 1].id)}>
                Xem bài trước · {ordered[prerequisite - 1].title}
              </button>
            )}
            {focus && (
              <>
                <p>{focus.prompt}</p>
                <small>{focus.source}</small>
                {link(focus)}
                {materials.map((doc) => (
                  <small key={doc.id}>
                    Tài liệu liên quan · {doc.title} · {doc.source}
                  </small>
                ))}
              </>
            )}
            <label>
              Chẩn đoán tiếp · gợi ý {date(Math.max(Date.now(), review!))}
              <input
                type="date"
                value={state.reviewDate ?? ""}
                onChange={(e) =>
                  onChange({ ...state, reviewDate: e.target.value })
                }
              />
            </label>
          </section>
          <h3>Lịch sử chẩn đoán</h3>
          {state.history
            .slice()
            .reverse()
            .map((r, i) => {
              const score = stats(r.items);
              return (
                <details className="tile" key={r.at}>
                  <summary>
                    Lần {state.history.length - i} · {date(r.at)} ·{" "}
                    {score.correct}/{score.attempted} đúng ·{" "}
                    {duration(r.seconds)}
                  </summary>
                  {r.items.map((q, k) => (
                    <div key={k}>
                      <h4>
                        {k + 1}. {q.skill} · {q.prompt}
                      </h4>
                      {feedback(q)}
                    </div>
                  ))}
                </details>
              );
            })}
        </>
      )}
    </section>
  );
}
