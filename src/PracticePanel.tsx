import { useEffect, useState } from "react";
import { grade, uid, type Library, type Lesson } from "./study";
import { markExam, reviewItems, session, type Item } from "./practice";
import "./practice.css";

type Props = {
  courseId?: string;
  data: Library;
  change: (next: Library) => void;
  openLesson: (note: Lesson) => void;
};
const format = (t: number) =>
  new Date(t).toLocaleString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
function localDate(now: number) {
  return new Date(now - 60000 * new Date(now).getTimezoneOffset())
    .toISOString()
    .slice(0, 16);
}

export function Practice({ data, change, openLesson, courseId }: Props) {
  const [now, tick] = useState(Date.now);
  const [minutes, setMinutes] = useState(5);
  const [queue, setQueue] = useState<Item[]>([]);
  const [index, setIndex] = useState(0);
  const [shown, reveal] = useState(false);
  const [picked, pick] = useState(-1);
  const [message, notify] = useState("");
  useEffect(() => {
    const timer = setInterval(() => tick(Date.now()), 15000);
    return () => clearInterval(timer);
  }, []);
  const items = reviewItems(data);
  const due = items.filter((i) => i.due <= now);
  const manual = data.tasks
    .filter((t) => !t.review)
    .sort((a, b) => a.due - b.due);
  const plan = session(due, minutes);
  const current = queue[index];
  const rows = [
    ...items.map((item) => ({ due: item.due || now, item, task: undefined })),
    ...manual
      .filter((t) => !t.done)
      .map((task) => ({ due: task.due, item: undefined, task })),
  ].sort((a, b) => a.due - b.due);
  function begin(q: Item[]) {
    setQueue(q);
    setIndex(0);
    reveal(false);
    pick(-1);
    notify("");
  }
  function advance(remembered: boolean) {
    const s = current.source;
    change(
      s.kind === "card"
        ? grade(data, s.note.id, s.card.id, remembered)
        : markExam(data, s, picked, uid()),
    );
    tick(Date.now());
    setIndex(index + 1);
    reveal(false);
    pick(-1);
    if (index + 1 === queue.length)
      notify("Đã hoàn thành " + queue.length + " câu. Lịch ôn đã cập nhật.");
  }
  if (current) {
    const s = current.source;
    const q = s.kind === "exam" ? s.question : null;
    return (
      <section className="practice q tile stack" key={current.id}>
        <div className="pageTitle">
          <span className="badge">
            Câu {index + 1} / {queue.length}
          </span>
          <button onClick={() => begin([])}>Dừng phiên</button>
        </div>
        <small>{current.context}</small>
        <h1
          tabIndex={-1}
          ref={(el) => {
            if (
              el &&
              !shown &&
              picked === -1 &&
              document.activeElement === document.body
            )
              el.focus();
          }}
        >
          {current.title}
        </h1>
        {q && (
          <fieldset className="practice-answers" disabled={shown}>
            <legend>Chọn một đáp án</legend>
            {q.choices?.map((choice, i) => (
              <label key={i}>
                <input
                  type="radio"
                  name="practiceChoice"
                  checked={picked === i}
                  onChange={() => pick(i)}
                />
                {choice}
              </label>
            ))}
          </fieldset>
        )}
        {!shown ? (
          <button
            className="primary"
            disabled={!!q && picked < 0}
            onClick={() => reveal(true)}
          >
            {q ? "Kiểm tra đáp án" : "Xem đáp án"}
          </button>
        ) : s.kind === "card" ? (
          <>
            <p role="status" className="call">
              {s.card.answer}
            </p>
            <div className="actions">
              <button className="outline" onClick={() => advance(false)}>
                Chưa nhớ
              </button>
              <button className="primary" onClick={() => advance(true)}>
                Đã nhớ
              </button>
            </div>
            <button onClick={() => openLesson(s.note)}>Đọc lại bài gốc</button>
          </>
        ) : (
          <>
            <div className="call" role="status">
              <strong>
                {picked === s.question.correct ? "Chính xác" : "Chưa đúng"}
              </strong>
              <p>Đáp án đúng · {s.question.choices?.[s.question.correct!]}</p>
              <p>{s.question.solution}</p>
            </div>
            <button
              className="primary"
              onClick={() => advance(picked === s.question.correct)}
            >
              Ghi nhận và tiếp tục
            </button>
          </>
        )}
        <small>Kết quả luyện tập không thay đổi điểm thi đã nộp.</small>
      </section>
    );
  }
  return (
    <div className="practice stack">
      <h1>Ôn tập và công việc</h1>
      {message && (
        <p role="status" className="highlight">
          {message}
        </p>
      )}
      <section className="tile stack">
        <h2>Phiên ôn ngắn</h2>
        <p>
          {due.length} câu có thể ôn ·{" "}
          {manual.filter((t) => !t.done && t.due <= now).length} việc đến hạn
        </p>
        <div className="practice-plan">
          <label>
            Thời gian (phút)
            <input
              type="number"
              min={1}
              max={120}
              step={1}
              value={minutes || ""}
              onChange={(e) =>
                setMinutes(
                  Math.min(
                    120,
                    Math.max(0, Math.floor(Number(e.target.value))),
                  ),
                )
              }
            />
          </label>
          <button
            className="primary"
            disabled={!plan.length}
            onClick={() => begin(plan)}
          >
            Bắt đầu · {plan.length} câu
          </button>
        </div>
        <small>
          Ước tính 1 phút mỗi thẻ, 2 phút mỗi câu thi. Ưu tiên câu đến hạn trước
          thẻ mới. Chưa nhớ sẽ ôn lại sau 10 phút. Các lần nhớ liên tiếp cách
          nhau 1, 3, 7, 14 rồi 30 ngày.
        </small>
        {!plan.length && due.length > 0 && (
          <p>Hãy tăng thời gian để đủ cho ít nhất một câu.</p>
        )}
      </section>
      <form
        className="tile practice-plan"
        onSubmit={(e) => {
          e.preventDefault();
          const form = new FormData(e.currentTarget);
          const due = new Date(String(form.get("due"))).getTime(),
            title = String(form.get("title")).trim();
          if (!Number.isFinite(due) || due < 0 || !title) {
            notify("Hãy nhập tên việc và thời hạn hợp lệ.");
            return;
          }
          change({
            ...data,
            tasks: [
              ...data.tasks,
              {
                id: uid(),
                title,
                due,
                done: false,
                ...(courseId ? { course: courseId } : {}),
              },
            ],
          });
          tick(Date.now());
          notify("Đã thêm việc.");
          e.currentTarget.reset();
        }}
      >
        <label>
          Việc cần làm
          <input
            name="title"
            required
            maxLength={180}
            placeholder="Ví dụ: Đọc lại chương 2"
          />
        </label>
        <label>
          Hạn hoàn thành
          <input
            name="due"
            type="datetime-local"
            required
            defaultValue={localDate(now)}
          />
        </label>
        <button className="outline">Thêm việc</button>
      </form>
      <section className="tile stack">
        <h2>Lịch ôn và hạn việc</h2>
        {!rows.length && (
          <p>
            Chưa có mục nào. Thêm câu tự hỏi vào bài học hoặc tạo việc cần làm.
          </p>
        )}
        {rows.map(({ item, task, due }) => (
          <div
            className="practice-entry"
            key={item ? "review-" + item.id : "manual-" + task.id}
          >
            <div>
              <small>
                {item?.due === 0
                  ? "Thẻ mới"
                  : (due <= now ? "Đến hạn · " : "Sắp tới · ") +
                    format(due)}{" "}
                · {item?.context ?? "Việc riêng"}
              </small>
              <h3>{item?.title ?? task?.title}</h3>
            </div>
            {item ? (
              <button className="outline" onClick={() => begin([item])}>
                {due > now ? "Ôn trước" : "Ôn ngay"}
              </button>
            ) : (
              <button
                className="outline"
                onClick={() =>
                  change({
                    ...data,
                    tasks: data.tasks.map((t) =>
                      t.id === task.id ? { ...t, done: true } : t,
                    ),
                  })
                }
              >
                Hoàn thành
              </button>
            )}
          </div>
        ))}
        {manual.some((t) => t.done) && (
          <details>
            <summary>
              Việc đã xong ({manual.filter((t) => t.done).length})
            </summary>
            {manual
              .filter((t) => t.done)
              .map((t) => (
                <div className="practice-entry" key={t.id}>
                  <span>{t.title}</span>
                  <button
                    onClick={() =>
                      change({
                        ...data,
                        tasks: data.tasks.map((x) =>
                          x.id === t.id ? { ...x, done: false } : x,
                        ),
                      })
                    }
                  >
                    Mở lại
                  </button>
                </div>
              ))}
          </details>
        )}
      </section>
    </div>
  );
}
