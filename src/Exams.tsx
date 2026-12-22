import { useMemo } from "react";
import { createSearchIndex } from "./searchIndex";
import { useState } from "react";
import { uid, type Library } from "./study";
import type { Exam, Question } from "./resources";
import "./exams.css";
import { Mock, StartMock } from "./MockPanel";
import { gradable, validChoices, score } from "./mock";

type Props = {
  focusQuestion?: string;
  data: Library;
  change: (next: Library) => void;
  openSource: (id: string, page: number) => void;
};
const normalized = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replaceAll("đ", "d");
export function Exams({ data, change, openSource, focusQuestion }: Props) {
  const courses = data.courses.filter((c) => !c.archived);
  const [selected, select] = useState(
    data.questions.find((q) => q.id === focusQuestion)?.course ?? "",
  );
  const [focused, focus] = useState(focusQuestion);
  const [tab, setTab] = useState<"questions" | "papers">("questions");
  const [draft, setDraft] = useState<Question>();
  const [paper, setPaper] = useState<Exam>();
  const [query, search] = useState("");
  const [missing, onlyMissing] = useState(false);
  const [chapter, filterChapter] = useState("");
  const [message, notify] = useState("");
  const [runId, viewRun] = useState("");
  const find = useMemo(
    () =>
      createSearchIndex(data.questions, (q) =>
        [q.code, q.prompt, q.topic].join(" "),
      ),
    [data.questions],
  );
  const active = data.runs.find((r) => r.submittedAt === null);
  const run = data.runs.find((r) => r.id === runId);
  const exam = run && data.exams.find((e) => e.id === run.exam);
  if (run && exam)
    return (
      <Mock
        data={data}
        change={change}
        run={run}
        exam={exam}
        openSource={openSource}
        close={() => {
          viewRun("");
          setTab("papers");
          select(exam.course);
          reset();
        }}
      />
    );
  const course = courses.find((c) => c.id === selected) ?? courses[0];
  if (!course)
    return (
      <section className="stack">
        <h1>Ngân hàng đề</h1>
        <p>Thêm hoặc khôi phục một môn học ở trang Hôm nay để bắt đầu.</p>
      </section>
    );
  const docs = data.docs.filter((d) => d.course === course.id);
  const questions = data.questions.filter((q) => q.course === course.id);
  const papers = data.exams.filter((e) => e.course === course.id);
  const byId = new Map(questions.map((q) => [q.id, q]));
  const cards = data.notes
    .filter((n) => course.chapters.some((h) => h.id === n.chapter))
    .flatMap((n) => n.cards.map((c) => ({ ...c, chapter: n.chapter })));
  const filtered = find(query).filter(
    (q) =>
      (!focused || q.id === focused) &&
      (!missing || q.label === "Chưa có") &&
      (!chapter || q.chapters.includes(chapter)) &&
      q.course === course.id,
  );
  const editing = !!draft || !!paper;
  function reset() {
    focus(undefined);
    setDraft(undefined);
    setPaper(undefined);
    search("");
    onlyMissing(false);
    filterChapter("");
    notify("");
  }
  function compose() {
    reset();
    if (tab === "questions")
      setDraft({
        id: uid(),
        course: course.id,
        prompt: "",
        topic: "",
        label: "Chưa có",
        source: "",
        page: 1,
        chapters: [],
        answer: "",
        solution: "",
      });
    else
      setPaper({
        id: uid(),
        course: course.id,
        title: "",
        term: course.term,
        category: "Giữa kỳ",
        group: "",
        questions: [],
        frozen: [],
        source: "",
      });
  }
  function sourceButton(id: string, page?: number) {
    const doc = docs.find((d) => d.id === id);
    return (
      doc && (
        <button
          type="button"
          className="highlight"
          onClick={() => openSource(id, page ?? doc.page)}
        >
          {doc.title}
          {page ? " · Trang " + page : ""}
        </button>
      )
    );
  }
  function item(q: Question) {
    return (
      <>
        <div className="tools">
          <span
            className={
              "badge " +
              (q.label === "Chưa có"
                ? "amber"
                : q.label === "Chính thức"
                  ? "jade"
                  : "")
            }
          >
            {q.label === "Chưa có" ? "Chưa có đáp án" : q.label}
          </span>
          <small>
            {[
              q.topic,
              ...course.chapters
                .filter((h) => q.chapters.includes(h.id))
                .map((h) => h.name),
            ]
              .filter(Boolean)
              .join(" · ")}
          </small>
        </div>
        <h3>
          {q.code && <small>{q.code} · </small>}
          {q.prompt}
        </h3>
        {q.choices && (
          <ol type="A">
            {q.choices.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ol>
        )}
        {q.answer && (
          <details>
            <summary>Đáp án và lời giải</summary>
            <p>{q.answer}</p>
            {q.solution && <p className="sub">{q.solution}</p>}
          </details>
        )}
        {!q.answer && q.solution && (
          <details>
            <summary>Gợi ý</summary>
            <p>{q.solution}</p>
          </details>
        )}
        {q.source && <div>{sourceButton(q.source, q.page)}</div>}
      </>
    );
  }
  function updatePaper(next: Exam) {
    change({
      ...data,
      exams: papers.some((e) => e.id === next.id)
        ? data.exams.map((e) => (e.id === next.id ? next : e))
        : [next, ...data.exams],
    });
    reset();
  }
  return (
    <section className="examHub stack">
      <div className="pageTitle">
        <h1>Ngân hàng đề</h1>
        {!editing && (
          <button className="primary" onClick={compose}>
            {tab === "questions" ? "Thêm câu hỏi" : "Tạo đề"}
          </button>
        )}
      </div>
      {!editing && active && (
        <div className="case stack">
          <strong>
            {active.paused ? "Bài thi tạm dừng" : "Đang thi"} ·{" "}
            {data.exams.find((e) => e.id === active.exam)?.title}
          </strong>
          <button className="primary" onClick={() => viewRun(active.id)}>
            Mở lại bài thi
          </button>
        </div>
      )}
      <label>
        Môn học
        <select
          disabled={editing}
          value={course.id}
          onChange={(e) => {
            select(e.target.value);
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
      {!editing && (
        <div className="tools">
          <button
            aria-pressed={tab === "questions"}
            className={tab === "questions" ? "on" : ""}
            onClick={() => {
              reset();
              setTab("questions");
            }}
          >
            Kho câu hỏi ({questions.length})
          </button>
          <button
            aria-pressed={tab === "papers"}
            className={tab === "papers" ? "on" : ""}
            onClick={() => {
              reset();
              setTab("papers");
            }}
          >
            Đề thi ({papers.length})
          </button>
        </div>
      )}
      {message && (
        <p role="status" className="highlight">
          {message}
        </p>
      )}
      {draft && (
        <form
          className="tile stack"
          onSubmit={(e) => {
            e.preventDefault();
            if (!validChoices(draft)) {
              notify(
                "Cần từ 2 đến 6 phương án khác nhau và một lựa chọn đúng.",
              );
              return;
            }
            if (
              !draft.prompt.trim() ||
              (draft.label !== "Chưa có" && !draft.answer.trim())
            ) {
              notify("Cần nhập nội dung câu hỏi và đáp án phù hợp với nhãn.");
              return;
            }
            const q = { ...draft, prompt: draft.prompt.trim() };
            change({
              ...data,
              questions: byId.has(q.id)
                ? data.questions.map((x) => (x.id === q.id ? q : x))
                : [q, ...data.questions],
            });
            reset();
            notify("Đã cập nhật kho câu hỏi.");
          }}
        >
          <h2>{byId.has(draft.id) ? "Sửa câu hỏi" : "Thêm câu hỏi"}</h2>
          {!!cards.length && !draft.choices && !byId.has(draft.id) && (
            <label>
              Lấy từ câu tự hỏi
              <select
                defaultValue=""
                onChange={(e) => {
                  const card = cards.find((c) => c.id === e.target.value);
                  if (card)
                    setDraft({
                      ...draft,
                      prompt: card.prompt,
                      answer: card.answer,
                      label: "Tham khảo",
                      chapters: [card.chapter],
                    });
                }}
              >
                <option value="" disabled>
                  Chọn câu có sẵn
                </option>
                {cards.map((c) => (
                  <option
                    key={c.id}
                    value={c.id}
                    disabled={c.prompt.length > 400 || c.answer.length > 10000}
                  >
                    {c.prompt.slice(0, 85)}
                    {c.prompt.length > 400 || c.answer.length > 10000
                      ? " (quá dài)"
                      : ""}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label>
            Mã câu (tùy chọn)
            <input
              maxLength={180}
              value={draft.code ?? ""}
              onChange={(e) => setDraft({ ...draft, code: e.target.value })}
            />
          </label>
          <label>
            Câu hỏi
            <textarea
              rows={3}
              required
              maxLength={400}
              value={draft.prompt}
              onChange={(e) => setDraft({ ...draft, prompt: e.target.value })}
            />
          </label>
          <label>
            Dạng bài hoặc mục tiêu
            <input
              maxLength={180}
              value={draft.topic}
              onChange={(e) => setDraft({ ...draft, topic: e.target.value })}
            />
          </label>
          <fieldset>
            <legend>Chương liên quan</legend>
            {course.chapters.map((h) => (
              <label className="tick" key={h.id}>
                <input
                  type="checkbox"
                  checked={draft.chapters.includes(h.id)}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      chapters: e.target.checked
                        ? [...draft.chapters, h.id]
                        : draft.chapters.filter((x) => x !== h.id),
                    })
                  }
                />
                {h.name}
              </label>
            ))}
          </fieldset>
          <div className="examFields">
            <label>
              Tài liệu nguồn
              <select
                required={draft.label === "Chính thức"}
                value={draft.source}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    source: e.target.value,
                    page: docs.find((d) => d.id === e.target.value)?.page ?? 1,
                  })
                }
              >
                <option value="">Chưa gắn nguồn</option>
                {docs.map((d) => (
                  <option value={d.id} key={d.id}>
                    {d.title}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Trang
              <input
                type="number"
                min={1}
                max={100000}
                required
                disabled={!draft.source}
                value={draft.page || ""}
                onChange={(e) =>
                  setDraft({ ...draft, page: Number(e.target.value) })
                }
              />
            </label>
          </div>
          <label className="tick">
            <input
              type="checkbox"
              checked={!!draft.choices}
              onChange={(e) =>
                setDraft(
                  e.target.checked
                    ? {
                        ...draft,
                        choices: [draft.answer.slice(0, 1000), ""],
                        correct: undefined,
                        answer: "",
                        label: "Tham khảo",
                      }
                    : {
                        ...draft,
                        choices: undefined,
                        correct: undefined,
                        label: draft.answer ? draft.label : "Chưa có",
                      },
                )
              }
            />
            Trắc nghiệm một đáp án
          </label>
          {draft.choices && (
            <fieldset className="stack">
              <legend>Phương án và khóa chấm</legend>
              {draft.choices.map((choice, i) => (
                <label key={i}>
                  Phương án {String.fromCharCode(65 + i)}
                  <input
                    maxLength={1000}
                    required
                    value={choice}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        choices: draft.choices!.map((v, j) =>
                          i === j ? e.target.value : v,
                        ),
                        answer:
                          draft.correct === i ? e.target.value : draft.answer,
                      })
                    }
                  />
                </label>
              ))}
              <div className="tools">
                <button
                  type="button"
                  className="outline"
                  disabled={draft.choices.length >= 6}
                  onClick={() =>
                    setDraft({ ...draft, choices: [...draft.choices!, ""] })
                  }
                >
                  Thêm phương án
                </button>
                <button
                  type="button"
                  disabled={draft.choices.length <= 2}
                  onClick={() => {
                    const choices = draft.choices!.slice(0, -1);
                    setDraft({
                      ...draft,
                      choices,
                      ...(draft.correct === choices.length
                        ? { correct: undefined, answer: "" }
                        : {}),
                    });
                  }}
                >
                  Bớt phương án cuối
                </button>
              </div>
              <label>
                Đáp án đúng
                <select
                  required
                  value={draft.correct ?? ""}
                  onChange={(e) => {
                    const correct = Number(e.target.value);
                    setDraft({
                      ...draft,
                      correct,
                      answer: draft.choices![correct],
                    });
                  }}
                >
                  <option value="" disabled>
                    Chọn phương án
                  </option>
                  {draft.choices.map((_, i) => (
                    <option key={i} value={i}>
                      {String.fromCharCode(65 + i)}
                    </option>
                  ))}
                </select>
              </label>
              <small>
                Để thi thử, chọn nhãn Chính thức sau khi kiểm tra khóa chấm với
                tài liệu nguồn.
              </small>
            </fieldset>
          )}
          <label>
            Nhãn đáp án
            <select
              value={draft.label}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  label: e.target.value as Question["label"],
                })
              }
            >
              {!draft.choices && <option>Chưa có</option>}
              <option>Tham khảo</option>
              <option>Chính thức</option>
            </select>
          </label>
          {draft.label === "Chính thức" && (
            <small>
              Chỉ dùng khi có tài liệu đáp án chính thức trong Thư viện. Chọn
              nguồn và trang ở trên.
            </small>
          )}
          {!draft.choices && (
            <label>
              Đáp án
              <textarea
                rows={2}
                required={draft.label !== "Chưa có"}
                maxLength={10000}
                placeholder="Để trống nếu chưa có đáp án"
                value={draft.answer}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    answer: e.target.value,
                    label: e.target.value.trim()
                      ? draft.label === "Chưa có"
                        ? "Tham khảo"
                        : draft.label
                      : "Chưa có",
                  })
                }
              />
            </label>
          )}
          {draft.label === "Chưa có" && !!draft.answer.trim() && (
            <small>Hãy xóa nội dung đáp án hoặc chọn nhãn khác.</small>
          )}
          <label>
            Lời giải hoặc gợi ý
            <textarea
              rows={3}
              placeholder="Giải thích từng bước và vì sao các phương án khác sai"
              maxLength={10000}
              value={draft.solution}
              onChange={(e) => setDraft({ ...draft, solution: e.target.value })}
            />
          </label>
          <div className="actions">
            <button type="button" onClick={reset}>
              Hủy
            </button>
            <button
              disabled={draft.label === "Chưa có" && !!draft.answer.trim()}
              className="primary"
            >
              Lưu câu hỏi
            </button>
          </div>
        </form>
      )}
      {paper && (
        <form
          className="tile stack"
          onSubmit={(e) => {
            e.preventDefault();
            if (
              !paper.questions.length ||
              [paper.title, paper.group, paper.category, paper.term].some(
                (s) => !s.trim(),
              )
            ) {
              notify("Điền đủ thông tin và chọn ít nhất một câu hỏi.");
              return;
            }
            updatePaper(paper);
            notify("Đã lưu bản nháp đề.");
          }}
        >
          <h2>Soạn đề</h2>
          {(["title", "term", "category", "group"] as const).map((k, i) => (
            <label key={k}>
              {["Tên đề", "Năm học và học kỳ", "Loại đề", "Lớp hoặc nhóm"][i]}
              <input
                required
                maxLength={400}
                value={paper[k]}
                onChange={(e) => setPaper({ ...paper, [k]: e.target.value })}
              />
            </label>
          ))}
          <label>
            Đề gốc
            <select
              value={paper.source}
              onChange={(e) => setPaper({ ...paper, source: e.target.value })}
            >
              <option value="">Đề tự soạn</option>
              {docs
                .filter((d) => d.rights !== "Cá nhân")
                .map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.title}
                  </option>
                ))}
            </select>
          </label>
          <small>
            Chỉ chọn đề đã công bố và được phép sử dụng. Tệp cá nhân không hiện
            trong danh sách này.
          </small>
          <fieldset>
            <legend>
              Chọn câu theo thứ tự đưa vào đề ({paper.questions.length})
            </legend>
            {questions.length === 0 && (
              <p>Trở về kho câu hỏi để thêm câu trước khi soạn đề.</p>
            )}
            {questions.map((q) => {
              const i = paper.questions.indexOf(q.id);
              return (
                <label key={q.id} className="tick">
                  <input
                    type="checkbox"
                    checked={i !== -1}
                    onChange={(e) =>
                      setPaper({
                        ...paper,
                        questions: e.target.checked
                          ? [...paper.questions, q.id]
                          : paper.questions.filter((id) => id !== q.id),
                      })
                    }
                  />
                  {i !== -1 ? i + 1 + ". " : ""}
                  {q.prompt}
                </label>
              );
            })}
          </fieldset>
          <div className="actions">
            <button type="button" onClick={reset}>
              Hủy
            </button>
            <button className="primary">Lưu đề</button>
          </div>
        </form>
      )}
      {!editing && (
        <>
          <div className="examFields">
            <label>
              Tìm kiếm
              <input
                type="search"
                placeholder={
                  tab === "questions"
                    ? "Nội dung, dạng bài"
                    : "Tên đề, kỳ, loại đề, lớp"
                }
                value={query}
                onChange={(e) => search(e.target.value)}
              />
            </label>
            {tab === "questions" && (
              <label>
                Chương
                <select
                  value={chapter}
                  onChange={(e) => filterChapter(e.target.value)}
                >
                  <option value="">Tất cả chương</option>
                  {course.chapters.map((h) => (
                    <option value={h.id} key={h.id}>
                      {h.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>
          {tab === "questions" ? (
            <>
              <label className="tick">
                <input
                  type="checkbox"
                  checked={missing}
                  onChange={(e) => onlyMissing(e.target.checked)}
                />
                Chỉ hiện câu chưa có đáp án (
                {questions.filter((q) => q.label === "Chưa có").length})
              </label>
              {focused && (
                <button className="outline" onClick={() => focus(undefined)}>
                  Xem tất cả câu hỏi
                </button>
              )}
              {!filtered.length && (
                <p className="tile">
                  {questions.length
                    ? "Không có câu khớp bộ lọc."
                    : "Thêm câu mới hoặc chọn câu tự hỏi từ bài học để bắt đầu."}
                </p>
              )}
              {filtered.map((q) => (
                <article className="tile stack" key={q.id}>
                  {item(q)}
                  <div>
                    <button
                      className="outline"
                      onClick={() => {
                        reset();
                        setDraft(q);
                      }}
                    >
                      Sửa câu hỏi
                    </button>
                  </div>
                </article>
              ))}
            </>
          ) : (
            <>
              {!papers.some((e) => matches(e, query)) && (
                <p className="tile">
                  {papers.length
                    ? "Không có đề phù hợp."
                    : "Chọn câu từ kho để tạo đề. Khi chốt, mỗi đề giữ riêng một bản câu hỏi và đáp án."}
                </p>
              )}
              {papers
                .filter((e) => matches(e, query))
                .map((e) => {
                  const locked = e.frozen.length > 0;
                  const list = locked
                    ? e.frozen
                    : e.questions.map((id) => byId.get(id)!);
                  return (
                    <article key={e.id} className="tile stack">
                      <div className="pageTitle">
                        <h2>{e.title}</h2>
                        <span
                          className={"badge " + (locked ? "jade" : "amber")}
                        >
                          {locked ? "Đã chốt" : "Bản nháp"}
                        </span>
                      </div>
                      <small>
                        {e.category} · {e.term} · {e.group} · {list.length} câu
                      </small>
                      {sourceButton(e.source)}
                      {locked && list.every(gradable) && !active && (
                        <StartMock
                          exam={e}
                          begin={(next) => {
                            change({ ...data, runs: [next, ...data.runs] });
                            viewRun(next.id);
                          }}
                        />
                      )}
                      {!list.every(gradable) && (
                        <small>
                          Để thi thử,{" "}
                          {locked
                            ? "tạo một đề mới"
                            : "chỉ chọn câu trắc nghiệm"}{" "}
                          với đầy đủ phương án, khóa chính thức và tài liệu
                          nguồn.
                        </small>
                      )}
                      {data.runs
                        .filter(
                          (r) => r.exam === e.id && r.submittedAt !== null,
                        )
                        .map((r) => (
                          <button
                            className="outline"
                            key={r.id}
                            onClick={() => viewRun(r.id)}
                          >
                            Xem lại ·{" "}
                            {new Date(r.submittedAt!).toLocaleString("vi-VN")} ·{" "}
                            {score(r, e)}/{list.length} đúng
                          </button>
                        ))}
                      <details>
                        <summary>Xem nội dung đề</summary>
                        {list.map((q, i) => (
                          <section key={q.id} className="stack case">
                            <strong>Câu {i + 1}</strong>
                            {item(q)}
                          </section>
                        ))}
                      </details>
                      {!locked && (
                        <div className="actions">
                          <button
                            className="outline"
                            onClick={() => {
                              reset();
                              setPaper(e);
                            }}
                          >
                            Sửa đề
                          </button>
                          <button
                            className="primary"
                            disabled={!list.length}
                            onClick={() => {
                              if (
                                confirm(
                                  "Chốt đề để giữ nguyên câu hỏi và lời giải? Sau khi chốt không thể sửa đề này.",
                                )
                              )
                                updatePaper({
                                  ...e,
                                  frozen: structuredClone(list),
                                });
                            }}
                          >
                            Chốt đề
                          </button>
                        </div>
                      )}
                    </article>
                  );
                })}
            </>
          )}
        </>
      )}
    </section>
  );
}
function matches(e: Exam, q: string) {
  return normalized([e.title, e.category, e.group, e.term].join(" ")).includes(
    normalized(q),
  );
}
