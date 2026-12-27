import { useEffect, useId, useState } from "react";
import type { ExtensionProps } from "../sdk";
import {
  alerts,
  eventList,
  kinds,
  localDay,
  overlaps,
  plannerConfig,
  sortEvents,
  weekDays,
  type StudyEvent,
} from "./models";

const dayLabel = (day: string) =>
  day.split("-").reverse().slice(0, 2).join("/");
const dayNames = [
  "Thứ hai",
  "Thứ ba",
  "Thứ tư",
  "Thứ năm",
  "Thứ sáu",
  "Thứ bảy",
  "Chủ nhật",
];
function blank(day: string, reminder: number): StudyEvent {
  return {
    id: crypto.randomUUID(),
    day,
    title: "",
    kind: kinds[0],
    time: "08:00",
    end: "09:30",
    course: "",
    done: false,
    reminder,
  };
}
export function WeeklyPlanner({
  compact,
  config,
  value,
  onChange,
  courses,
}: ExtensionProps) {
  const parsed = plannerConfig.safeParse(config);
  const [now, setNow] = useState(Date.now);
  const today = localDay(new Date(now));
  const [anchor, setAnchor] = useState(today);
  const [draft, setDraft] = useState<StudyEvent | null>(null);
  const [remove, setRemove] = useState("");
  const [error, setError] = useState("");
  const [weeks, setWeeks] = useState(1);
  const listId = useId();
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);
  if (!parsed.success)
    return (
      <p role="alert">
        Cấu hình lịch chưa hợp lệ. Kiểm tra ngày, giờ và tên sự kiện.
      </p>
    );
  const saved = eventList.safeParse(value ?? parsed.data.events ?? []);
  if (!saved.success)
    return (
      <p role="alert">Lịch đã lưu không hợp lệ. Dữ liệu cũ vẫn được giữ.</p>
    );
  const events = sortEvents(saved.data);
  const days = weekDays(compact ? today : anchor);
  const current = events.filter((e) => days.includes(e.day));
  const due = alerts(events, now);
  const soon = events.filter(
    (e) => !e.done && new Date(e.day + "T" + e.end).getTime() >= now,
  );
  function edit(e: StudyEvent | null) {
    setDraft(e);
    setWeeks(1);
    setRemove("");
    setError("");
  }
  function patch(change: Partial<StudyEvent>) {
    if (draft) setDraft({ ...draft, ...change });
  }
  function save() {
    if (!draft) return;
    const entries = Array.from({ length: weeks }, (_, i) => {
      const d = new Date(draft.day + "T12:00");
      d.setDate(d.getDate() + 7 * i);
      return {
        ...draft,
        id: i ? crypto.randomUUID() : draft.id,
        day: localDay(d),
        end: draft.kind === "Hạn nộp" ? draft.time : draft.end,
      };
    });
    const checked = eventList.safeParse([
      ...events.filter((e) => e.id !== draft.id),
      ...entries,
    ]);
    if (!checked.success) {
      setError(
        events.length + weeks > 360
          ? "Lịch chứa tối đa 360 mục. Hãy giảm số tuần lặp."
          : "Điền tên và ngày hợp lệ. Giờ kết thúc cần sau giờ bắt đầu.",
      );
      return;
    }
    onChange(checked.data);
    setAnchor(draft.day);
    edit(null);
  }
  const editing = events.some((e) => e.id === draft?.id);
  function item(e: StudyEvent) {
    return (
      <li
        className="ex-event"
        data-kind={kinds.indexOf(e.kind)}
        data-done={e.done}
        key={e.id}
      >
        <strong>
          {e.time}
          {e.kind !== "Hạn nộp" && "–" + e.end}
        </strong>
        <span>
          {e.kind}
          {e.course && " · " + e.course}
        </span>
        <b>{e.title}</b>
        {e.done ? (
          <span>Đã xong</span>
        ) : (
          events.some((other) => overlaps(e, other)) && (
            <span className="ex-warning">Trùng giờ</span>
          )
        )}
        {!compact && (
          <div className="ex-tools">
            <button
              type="button"
              aria-label={"Sửa " + e.title}
              onClick={() => edit(e)}
            >
              Sửa
            </button>
            <button
              type="button"
              aria-label={(e.done ? "Mở lại " : "Hoàn tất ") + e.title}
              onClick={() =>
                onChange(
                  events.map((row) =>
                    row.id === e.id ? { ...row, done: !row.done } : row,
                  ),
                )
              }
            >
              {e.done ? "Mở lại" : "Xong"}
            </button>
          </div>
        )}
      </li>
    );
  }
  return (
    <div className="ex21">
      <div role="status">
        {due.length > 0 && (
          <div className="ex-alert">
            <strong>Nhắc lịch · {due.length}</strong>
            {due.slice(0, compact ? 2 : 6).map((e) => (
              <div key={e.id}>
                {e.kind === "Hạn nộp" &&
                now > new Date(e.day + "T" + e.time).getTime()
                  ? "Quá hạn · "
                  : ""}
                {dayLabel(e.day)} lúc {e.time} · {e.title}
              </div>
            ))}
          </div>
        )}
      </div>
      {compact ? (
        <>
          <strong>
            {current.filter((e) => !e.done).length} mục còn lại trong tuần
          </strong>
          {soon.length > 0 ? (
            <ul className="ex-upcoming">
              {soon.slice(0, 3).map((e) => (
                <li key={e.id}>
                  <time>
                    {dayLabel(e.day)} · {e.time}
                  </time>{" "}
                  {e.title}
                </li>
              ))}
            </ul>
          ) : (
            <p>Thêm buổi học đầu tiên trong Lịch tuần.</p>
          )}
        </>
      ) : (
        <>
          <div className="ex-tools">
            <button
              type="button"
              className="outline"
              onClick={() => setAnchor(weekDays(anchor, -1)[0])}
              aria-label="Tuần trước"
            >
              ←
            </button>
            <strong>
              {dayLabel(days[0])} – {dayLabel(days[6])}/{days[6].slice(0, 4)}
            </strong>
            <button
              type="button"
              className="outline"
              onClick={() => setAnchor(weekDays(anchor, 1)[0])}
              aria-label="Tuần sau"
            >
              →
            </button>
            <button type="button" onClick={() => setAnchor(today)}>
              Hôm nay
            </button>
            <button
              type="button"
              className="primary"
              onClick={() =>
                edit(
                  blank(
                    days.includes(today) ? today : days[0],
                    parsed.data.reminder ?? 15,
                  ),
                )
              }
            >
              Thêm lịch
            </button>
          </div>
          {draft && (
            <form
              className="ex-editor"
              onSubmit={(ev) => {
                ev.preventDefault();
                save();
              }}
            >
              <h3>{editing ? "Sửa lịch" : "Lịch mới"}</h3>
              <div className="ex-form">
                <label>
                  Tên sự kiện
                  <input
                    name="title"
                    maxLength={90}
                    placeholder="Ôn lập lịch CPU"
                    value={draft.title}
                    required
                    onChange={(e) => patch({ title: e.target.value })}
                  />
                </label>
                <label>
                  Môn học
                  <input
                    name="course"
                    maxLength={60}
                    list={listId}
                    value={draft.course}
                    placeholder="IT007"
                    onChange={(e) => patch({ course: e.target.value })}
                  />
                </label>
                <datalist id={listId}>
                  {courses.map((c) => (
                    <option key={c.id} value={c.code}>
                      {c.name}
                    </option>
                  ))}
                </datalist>
                <label>
                  Loại
                  <select
                    name="kind"
                    value={draft.kind}
                    onChange={(e) =>
                      patch({ kind: e.target.value as StudyEvent["kind"] })
                    }
                  >
                    {kinds.map((k) => (
                      <option key={k}>{k}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Ngày
                  <input
                    name="day"
                    type="date"
                    required
                    value={draft.day}
                    min="1900-01-01"
                    max="2199-12-31"
                    onChange={(e) => patch({ day: e.target.value })}
                  />
                </label>
                <label>
                  {draft.kind === "Hạn nộp" ? "Nộp trước" : "Bắt đầu"}
                  <input
                    name="time"
                    type="time"
                    required
                    value={draft.time}
                    onChange={(e) => patch({ time: e.target.value })}
                  />
                </label>
                {draft.kind !== "Hạn nộp" && (
                  <label>
                    Kết thúc
                    <input
                      name="end"
                      type="time"
                      value={draft.end}
                      required
                      onChange={(e) => patch({ end: e.target.value })}
                    />
                  </label>
                )}
                <label>
                  Nhắc trước
                  <select
                    name="reminder"
                    value={draft.reminder ?? ""}
                    onChange={(e) =>
                      patch({
                        reminder:
                          e.target.value === "" ? null : Number(e.target.value),
                      })
                    }
                  >
                    <option value="">Không nhắc</option>
                    {[
                      ...new Set([0, 15, 30, 60, 1440, draft.reminder ?? 15]),
                    ].map((n) => (
                      <option key={n} value={n}>
                        {n === 0
                          ? "Đúng giờ"
                          : n === 1440
                            ? "1 ngày"
                            : n + " phút"}
                      </option>
                    ))}
                  </select>
                </label>
                {!editing && (
                  <label>
                    Số tuần lặp
                    <select
                      name="repeat"
                      value={weeks}
                      onChange={(e) => setWeeks(Number(e.target.value))}
                    >
                      {Array.from({ length: 20 }, (_, i) => (
                        <option key={i} value={i + 1}>
                          {i === 0 ? "Một lần" : i + 1 + " tuần"}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
              </div>
              <small>
                Lời nhắc xuất hiện khi bạn đang xem lịch hoặc tiện ích trên
                Dashboard. Mỗi lần lặp được lưu riêng.
              </small>
              {error && <p role="alert">{error}</p>}
              {remove ? (
                <div className="ex-tools">
                  <span>Xóa mục này?</span>
                  <button type="button" onClick={() => setRemove("")}>
                    Giữ lại
                  </button>
                  <button
                    type="button"
                    className="outline"
                    onClick={() => {
                      onChange(events.filter((e) => e.id !== remove));
                      edit(null);
                    }}
                  >
                    Xác nhận xóa
                  </button>
                </div>
              ) : (
                <div className="ex-tools">
                  <button className="primary" type="submit">
                    Lưu lịch
                  </button>
                  <button type="button" onClick={() => edit(null)}>
                    Hủy
                  </button>
                  {editing && (
                    <button
                      type="button"
                      className="ex-warning"
                      onClick={() => setRemove(draft.id)}
                    >
                      Xóa mục
                    </button>
                  )}
                </div>
              )}
            </form>
          )}
          <div className="ex-week">
            {days.map((day, i) => {
              const dayEvents = current.filter((e) => e.day === day);
              return (
                <section
                  className="ex-day"
                  key={day}
                  aria-current={day === today ? "date" : undefined}
                >
                  <h3>
                    {dayNames[i]} <time dateTime={day}>{dayLabel(day)}</time>
                  </h3>
                  {dayEvents.length > 0 && <ul>{dayEvents.map(item)}</ul>}
                  <button
                    type="button"
                    className="ex-add"
                    onClick={() => edit(blank(day, parsed.data.reminder ?? 15))}
                    aria-label={"Thêm lịch " + dayLabel(day)}
                  >
                    + Thêm
                  </button>
                </section>
              );
            })}
          </div>
          <small>
            {current.filter((e) => e.done).length}/{current.length} mục đã xong
            · Giờ địa phương
          </small>
        </>
      )}
    </div>
  );
}
