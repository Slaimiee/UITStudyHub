import { useEffect, useRef, useState } from "react";
import type { Library } from "./study";
import type { Exam } from "./resources";
import {
  advance,
  expire,
  remainingMs,
  score,
  startRun,
  type Run,
} from "./mock";

type Props = {
  data: Library;
  change: (d: Library) => void;
  run: Run;
  exam: Exam;
  openSource: (id: string, page: number) => void;
  close: () => void;
};
export function Mock({ data, change, run: r, exam, openSource, close }: Props) {
  const [now, setNow] = useState(Date.now);
  const [confirm, showConfirm] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const questions = exam.frozen;
  const q = questions[r.index];
  function save(next: Run) {
    if (next !== r)
      change({
        ...data,
        runs: data.runs.map((x) => (x.id === r.id ? next : x)),
      });
  }
  useEffect(() => {
    if (r.submittedAt !== null || r.paused) return;
    function tick() {
      const time = Date.now();
      setNow(time);
      const finished = expire(r, time);
      if (finished !== r)
        change({
          ...data,
          runs: data.runs.map((x) => (x.id === r.id ? finished : x)),
        });
    }
    tick();
    const id = window.setInterval(tick, 250);
    return () => window.clearInterval(id);
  }, [r, data, change]);
  useEffect(() => {
    heading.current?.focus();
  }, [r.id, r.index, r.submittedAt, r.paused]);
  const seconds = Math.ceil(remainingMs(r, now) / 1000);
  const time =
    Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
  const missing = r.answers.filter((x) => x === -1).length;
  const correct = score(r, exam);
  if (r.submittedAt !== null)
    return (
      <section className="examHub stack">
        <div className="pageTitle">
          <h1 tabIndex={-1} ref={heading}>
            Kết quả thi thử
          </h1>
          <button className="outline" onClick={close}>
            Về danh sách đề
          </button>
        </div>
        <div className="tile stack">
          <h2>{exam.title}</h2>
          <div className="tools">
            <span className="badge jade">
              {correct}/{questions.length} câu đúng
            </span>
            <span className="badge">
              {((10 * correct) / questions.length).toLocaleString("vi-VN", {
                maximumFractionDigits: 2,
              })}
              /10 điểm
            </span>
            <small>{missing} câu bỏ trống</small>
          </div>
          <p className="sub">
            {r.remaining === 0 ? "Hết giờ · Tự động nộp" : "Đã nộp bài"} lúc{" "}
            {new Date(r.submittedAt).toLocaleString("vi-VN")} · Thời gian làm
            bài {Math.ceil((r.duration - r.remaining) / 1000)} giây
          </p>
        </div>
        {questions.map((question, i) => {
          const pick = r.answers[i],
            ok = question.correct === pick;
          return (
            <article className="tile stack" key={question.id}>
              <div>
                <span className={"badge " + (ok ? "jade" : "amber")}>
                  Câu {i + 1} · {ok ? "Đúng" : pick === -1 ? "Bỏ trống" : "Sai"}
                </span>
              </div>
              <h3>{question.prompt}</h3>
              <div>
                <p>
                  Bạn chọn{" "}
                  <strong>
                    {pick === -1 ? "Chưa chọn" : question.choices![pick]}
                  </strong>
                </p>
                <p>
                  Đáp án chính thức <strong>{question.answer}</strong>
                </p>
              </div>
              {question.solution && (
                <div className="call">
                  <p>{question.solution}</p>
                </div>
              )}
              {!ok && (
                <label>
                  Nguyên nhân câu {i + 1}
                  <select
                    value={r.causes[i]}
                    onChange={(e) =>
                      save({
                        ...r,
                        causes: r.causes.map((v, j) =>
                          i === j ? e.target.value : v,
                        ),
                      })
                    }
                  >
                    <option value="">Chọn nguyên nhân</option>
                    {[
                      "Quên kiến thức",
                      "Đọc nhầm đề",
                      "Nhầm cách giải",
                      "Thiếu thời gian",
                      "Khác",
                    ].map((reason) => (
                      <option key={reason}>{reason}</option>
                    ))}
                  </select>
                </label>
              )}
              <div>
                <button
                  className="highlight"
                  onClick={() => openSource(question.source, question.page)}
                >
                  Đối chiếu nguồn · Trang {question.page}
                </button>
              </div>
            </article>
          );
        })}
      </section>
    );
  return (
    <section className="examHub stack">
      <div className="pageTitle">
        <h1 tabIndex={-1} ref={heading}>
          {exam.title}
        </h1>
        <span
          role="timer"
          aria-label="Thời gian còn lại"
          className={"badge mockTimer " + (seconds <= 60 ? "amber" : "")}
        >
          {time}
        </span>
      </div>
      {r.paused ? (
        <div className="tile stack">
          <h2>Đã tạm dừng</h2>
          <p>
            Đã trả lời {questions.length - missing}/{questions.length} câu. Thời
            gian còn lại được giữ nguyên.
          </p>
          <div className="actions">
            <button onClick={close}>Về danh sách đề</button>
            <button
              className="primary"
              onClick={() => {
                setNow(Date.now());
                save(advance(r, { kind: "resume" }));
              }}
            >
              Tiếp tục làm bài
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="pageTitle">
            <span className="sub">
              Đã trả lời {questions.length - missing}/{questions.length} câu
            </span>
            <button
              className="outline"
              onClick={() => {
                showConfirm(false);
                save(advance(r, { kind: "pause" }));
              }}
            >
              Tạm dừng
            </button>
          </div>
          <div className="bar">
            <i
              style={{
                width:
                  ((questions.length - missing) * 100) / questions.length + "%",
              }}
            />
          </div>
          <div className="tile stack">
            <h2>
              Câu {r.index + 1} · {q.prompt}
            </h2>
            <fieldset className="mockChoices" key={q.id}>
              <legend>Chọn một đáp án</legend>
              {q.choices!.map((text, i) => (
                <label
                  className={"tick " + (r.answers[r.index] === i ? "on" : "")}
                  key={i}
                >
                  <input
                    type="radio"
                    name="answer"
                    checked={r.answers[r.index] === i}
                    onChange={() =>
                      save(advance(r, { kind: "answer", value: i }))
                    }
                  />
                  {String.fromCharCode(65 + i)}. {text}
                </label>
              ))}
            </fieldset>
            <div className="tools">
              <button
                className="outline"
                disabled={!r.index}
                onClick={() =>
                  save(advance(r, { kind: "navigate", index: r.index - 1 }))
                }
              >
                Câu trước
              </button>
              <button
                disabled={r.answers[r.index] === -1}
                onClick={() => save(advance(r, { kind: "answer", value: -1 }))}
              >
                Bỏ chọn
              </button>
              {r.index < questions.length - 1 && (
                <button
                  className="primary"
                  onClick={() =>
                    save(advance(r, { kind: "navigate", index: r.index + 1 }))
                  }
                >
                  Câu tiếp theo
                </button>
              )}
            </div>
          </div>
          <div className="tools">
            {questions.map((item, i) => (
              <button
                key={item.id}
                aria-current={i === r.index ? "step" : undefined}
                aria-label={
                  "Câu " +
                  (i + 1) +
                  (r.answers[i] >= 0 ? " đã chọn" : " chưa chọn")
                }
                className={i === r.index ? "on" : "outline"}
                onClick={() => save(advance(r, { kind: "navigate", index: i }))}
              >
                {i + 1}
                {r.answers[i] >= 0 ? " ✓" : ""}
              </button>
            ))}
          </div>
          {confirm ? (
            <div className="tile stack">
              <p role="status">
                {missing ? "Còn " + missing + " câu chưa trả lời. " : ""}Sau khi
                nộp sẽ không thể sửa lựa chọn.
              </p>
              <div className="actions">
                <button onClick={() => showConfirm(false)}>Quay lại</button>
                <button
                  className="primary"
                  onClick={() => save(advance(r, { kind: "submit" }))}
                >
                  Xác nhận nộp
                </button>
              </div>
            </div>
          ) : (
            <button className="primary" onClick={() => showConfirm(true)}>
              Nộp bài
            </button>
          )}
          <small>
            Đồng hồ vẫn chạy nếu bạn chuyển trang hoặc đóng trình duyệt mà chưa
            tạm dừng.
          </small>
        </>
      )}
    </section>
  );
}

export function StartMock({
  exam,
  begin,
}: {
  exam: Exam;
  begin: (run: Run) => void;
}) {
  return (
    <form
      className="tools mockStart"
      onSubmit={(e) => {
        e.preventDefault();
        begin(
          startRun(exam, Number(new FormData(e.currentTarget).get("minutes"))),
        );
      }}
    >
      <label>
        Thời gian (phút)
        <input
          name="minutes"
          type="number"
          min={1}
          max={180}
          defaultValue={15}
          required
        />
      </label>
      <button className="primary">Bắt đầu thi thử</button>
    </form>
  );
}
