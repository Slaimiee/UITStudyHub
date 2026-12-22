import { useEffect, useState, useRef, useLayoutEffect } from "react";
import {
  type Paper,
  type Attempt,
  elapsedMs,
  pause,
  resume,
  submit,
  score,
} from "./paper";
import { feedback } from "./tutor";
import "./paperAttempt.css";

type Props = {
  paper: Paper;
  run: Attempt;
  save: (run: Attempt) => void;
  open: (source: string, position: number) => void;
  back: () => void;
};
function download(value: string, name: string) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob([value], { type: "text/plain;charset=utf-8" }),
  );
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
function clock(ms: number) {
  const s = Math.ceil(Math.max(ms, 0) / 1000);
  return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
}
export default function PaperAttempt(props: Props) {
  return <Session key={props.run.id} {...props} />;
}
function Session({ paper, run, save, open, back }: Props) {
  const [i, choose] = useState(0),
    [now, time] = useState(Date.now),
    [hand, write] = useState(false),
    [message, notify] = useState(""),
    [busy, request] = useState<number | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const latest = useRef<{ run: Attempt; save: Props["save"] } | null>(null);
  useLayoutEffect(() => {
    latest.current = { run, save };
    return () => {
      latest.current = null;
    };
  }, [run, save]);
  const done = !!run.submitted,
    paused = !done && !run.started;
  useEffect(() => {
    if (done || paused) return;
    function tick() {
      const t = Date.now();
      time(t);
      const state = latest.current;
      if (
        state &&
        state.run.exam &&
        elapsedMs(state.run, paper, t) >= paper.minutes * 60000
      )
        state.save(submit(state.run, paper, t));
    }
    tick();
    const id = setInterval(tick, 500);
    return () => clearInterval(id);
  }, [done, paused, paper]);
  useEffect(() => {
    heading.current?.focus();
  }, [i, done, paused]);
  const q = paper.items[i],
    a = run.answers[i],
    spent = elapsedMs(run, paper, now),
    missing = run.answers.filter((x) => !x.text.trim()).length;
  const rubric = paper.id.startsWith("it004-");
  const scale = rubric ? q.weight : 10;
  const total = done ? score(run, paper) : null;
  function edit(patch: Partial<typeof a>, index = i) {
    const state = latest.current;
    if (!state) return;
    state.save({
      ...state.run,
      answers: state.run.answers.map((x, j) =>
        j === index ? { ...x, ...patch } : x,
      ),
    });
  }
  async function review() {
    request(i);
    notify("");
    try {
      const result = await feedback(
        [
          q.prompt,
          ...q.options.map((v, j) => String.fromCharCode(65 + j) + ". " + v),
          q.starter,
        ].join("\n"),
        q.answer,
        a.text,
        q.criteria,
      );
      edit(
        {
          comment: [a.comment, result.comment]
            .filter(Boolean)
            .join("\n")
            .slice(-30000),
          suggestion: result.points,
        },
        i,
      );
      notify("Đã nhận góp ý cho câu " + (i + 1));
    } catch (e) {
      notify(
        e instanceof Error
          ? e.message
          : "Không thể lấy góp ý. Bạn vẫn có thể tự chấm.",
      );
    } finally {
      request(null);
    }
  }
  const output = [
    paper.title,
    ...paper.items.map((item, j) =>
      [
        "Câu " + (j + 1) + ". " + item.prompt,
        ...item.options.map((v, k) => String.fromCharCode(65 + k) + ". " + v),
        run.answers[j].text || "(Bỏ trống)",
      ].join("\n"),
    ),
    run.notes,
  ].join("\n\n");
  const sql = /\b(create table|insert into|select|sql)\b/i.test(q.starter);
  const ref = (
    <>
      <p>
        {q.status} · {q.answer || "Chưa có đáp án"}
      </p>
      {q.evidence && <p>Căn cứ · {q.evidence}</p>}
    </>
  );
  return (
    <section className="paperAttempt stack">
      <div className="paRow">
        <button className="outline" onClick={back}>
          Quay lại
        </button>
        <strong>
          {done ? "Đã nộp" : run.exam ? "Thi thử" : "Luyện tập"} · {paper.title}
        </strong>
      </div>
      <div className="paRow">
        <strong role="timer">
          {done || !run.exam
            ? "Đã làm " + clock(spent)
            : "Còn " + clock(paper.minutes * 60000 - spent)}
        </strong>
        {done ? (
          <b>
            {total === null
              ? "Chưa đủ điểm từng câu"
              : "Điểm " + total.toFixed(2) + "/10"}
          </b>
        ) : run.exam ? (
          <span>Hết giờ tự nộp bài</span>
        ) : (
          <>
            <button
              className="outline"
              onClick={() =>
                save((paused ? resume : pause)(run, paper, Date.now()))
              }
            >
              {paused ? "Tiếp tục" : "Tạm dừng"}
            </button>
            <button
              className="outline"
              onClick={() =>
                save({ ...run, elapsed: 0, started: paused ? 0 : Date.now() })
              }
            >
              Đặt lại đồng hồ
            </button>
          </>
        )}
      </div>
      {paused ? (
        <h2 ref={heading} tabIndex={-1}>
          Đang tạm dừng
        </h2>
      ) : (
        <>
          <div role="group" className="paRow" aria-label="Chọn câu">
            {run.answers.map((answer, j) => (
              <button
                key={j}
                className={i === j ? "primary" : "outline"}
                aria-current={i === j ? "step" : undefined}
                aria-label={
                  "Câu " +
                  (j + 1) +
                  (answer.text.trim() ? ", đã làm" : ", bỏ trống")
                }
                onClick={() => choose(j)}
              >
                {j + 1}
                {done
                  ? " · " + (answer.points ?? "—")
                  : answer.text.trim()
                    ? " ✓"
                    : ""}
              </button>
            ))}
          </div>
          <div className="paGrid" key={i}>
            <article className="stack">
              <h2 ref={heading} tabIndex={-1}>
                Câu {i + 1} · {q.format}
              </h2>
              <small>
                {q.origin} · {q.topic} ·{" "}
                {q.minutes > 0 ? q.minutes + " phút · " : ""}Trọng số {q.weight}
              </small>
              <p>{q.prompt}</p>
              {q.starter && (
                <>
                  <pre>{q.starter}</pre>
                  <button
                    className="outline"
                    onClick={() =>
                      download(
                        q.starter,
                        "cau-" +
                          (i + 1) +
                          (sql
                            ? ".sql"
                            : q.starter.includes("\t")
                              ? ".tsv"
                              : ".txt"),
                      )
                    }
                  >
                    Tải tệp khởi đầu
                  </button>
                </>
              )}
              {q.options.length ? (
                <fieldset disabled={done}>
                  <legend>Chọn đáp án</legend>
                  {q.options.map((v, j) => {
                    const letter = String.fromCharCode(65 + j);
                    return (
                      <label key={j}>
                        <input
                          type="radio"
                          name="choice"
                          checked={a.text === letter}
                          onChange={() => edit({ text: letter })}
                        />
                        {letter}. {v}
                      </label>
                    );
                  })}
                </fieldset>
              ) : (
                <>
                  {!done && (
                    <div className="paRow">
                      {["Gõ trực tiếp", "Viết tay"].map((title, j) => (
                        <button
                          key={title}
                          className={hand === !!j ? "primary" : "outline"}
                          aria-pressed={hand === !!j}
                          onClick={() => write(!!j)}
                        >
                          {title}
                        </button>
                      ))}
                    </div>
                  )}
                  <label>
                    {done
                      ? "Bài đã nộp"
                      : hand
                        ? "Chép lại bài làm trên giấy"
                        : "Bài làm"}
                    <textarea
                      maxLength={30000}
                      readOnly={done}
                      value={a.text}
                      onChange={(e) => edit({ text: e.target.value })}
                    />
                  </label>
                </>
              )}
              {!done && (
                <small>Bản nháp tự lưu · Còn {missing} câu trống</small>
              )}
              <div className="paRow">
                {i > 0 && (
                  <button className="outline" onClick={() => choose(i - 1)}>
                    Câu trước
                  </button>
                )}
                {i + 1 < paper.items.length && (
                  <button className="primary" onClick={() => choose(i + 1)}>
                    Câu tiếp
                  </button>
                )}
                {!done && (
                  <button
                    className="outline"
                    onClick={() => {
                      if (
                        window.confirm(
                          "Nộp bài và khóa câu trả lời? Còn " +
                            missing +
                            " câu trống.",
                        )
                      )
                        save(submit(run, paper, Date.now()));
                    }}
                  >
                    Nộp bài
                  </button>
                )}
              </div>
            </article>
            <section className="stack">
              {run.exam && !done ? (
                <p>Gợi ý, nguồn và lời giải sẽ mở sau khi nộp bài.</p>
              ) : (
                <>
                  {q.source && (
                    <button
                      className="outline"
                      onClick={() => open(q.source, q.position)}
                    >
                      Xem tài liệu gốc
                    </button>
                  )}
                  {!done && (
                    <>
                      <details>
                        <summary>Câu hỏi định hướng</summary>
                        <p>
                          Đề cho dữ kiện nào? Bạn cần tìm hoặc chứng minh điều
                          gì?
                        </p>
                      </details>
                      {[q.hint1, q.hint2].map(
                        (v, j) =>
                          v && (
                            <details key={j}>
                              <summary>Gợi ý {j + 1}</summary>
                              <p>{v}</p>
                            </details>
                          ),
                      )}
                    </>
                  )}
                  {done ? (
                    ref
                  ) : (
                    <details>
                      <summary>Kết quả kỳ vọng</summary>
                      {ref}
                    </details>
                  )}
                  {q.solution && (
                    <details>
                      <summary>Lời giải</summary>
                      <p>{q.solution}</p>
                    </details>
                  )}
                </>
              )}
              {done && (
                <>
                  <h3>Chấm câu {i + 1}</h3>
                  {a.feedback && <p>{a.feedback}</p>}
                  {q.criteria.length > 0 && (
                    <fieldset>
                      <legend>Tự chấm theo tiêu chí</legend>
                      {q.criteria.map((c, j) => (
                        <label key={j}>
                          <input
                            type="checkbox"
                            checked={!!a.checks[j]}
                            onChange={(e) => {
                              const checks = q.criteria.map((_, k) =>
                                k === j ? e.target.checked : !!a.checks[k],
                              );
                              edit({
                                checks,
                                points:
                                  Math.round(
                                    (1000 * checks.filter(Boolean).length) /
                                      checks.length,
                                  ) / 100,
                              });
                            }}
                          />
                          {c}
                        </label>
                      ))}
                    </fieldset>
                  )}
                  <label>
                    Điểm xác nhận /{scale}
                    <input
                      type="number"
                      min="0"
                      max={scale}
                      step={rubric ? "0.25" : "any"}
                      value={
                        a.points === null
                          ? ""
                          : Math.round(a.points * scale * 100) / 1000
                      }
                      onChange={(e) => {
                        if (e.target.validity.valid)
                          edit({
                            points:
                              e.target.value === ""
                                ? null
                                : (e.target.valueAsNumber * 10) / scale,
                          });
                      }}
                    />
                  </label>
                  {a.comment && (
                    <p>
                      AI đề xuất {a.suggestion}/10 · {a.comment}
                    </p>
                  )}
                  {a.text.trim() && (
                    <button
                      className="outline"
                      disabled={
                        busy !== null ||
                        q.status === "Mâu thuẫn" ||
                        !q.answer.trim()
                      }
                      onClick={review}
                    >
                      {busy === i
                        ? "Đang lấy góp ý…"
                        : "Gửi bài câu này cho AI góp ý"}
                    </button>
                  )}
                </>
              )}
              <details>
                <summary>Nháp toàn đề</summary>
                <label>
                  Ghi chú
                  <textarea
                    maxLength={30000}
                    readOnly={done}
                    value={run.notes}
                    onChange={(e) => save({ ...run, notes: e.target.value })}
                  />
                </label>
              </details>
              <div className="paRow">
                <button
                  className="outline"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(output);
                      notify("Đã sao chép bài làm");
                    } catch {
                      notify("Không thể sao chép. Hãy tải bài làm.");
                    }
                  }}
                >
                  Sao chép bài
                </button>
                <button
                  className="outline"
                  onClick={() => download(output, "bai-lam.txt")}
                >
                  Tải bài làm
                </button>
              </div>
              <span role="status">{message}</span>
            </section>
          </div>
        </>
      )}
    </section>
  );
}
