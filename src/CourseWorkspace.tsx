import { Ordered } from "./Personalize";
import { sorted, type Design } from "./layout";
import { subject, templates } from "./subjects";
import { type Course, type Library, type Lesson } from "./study";
import { tools, type CourseTool } from "./courseProfile";
import { courseProgress } from "./courseScope";
import { diagnosticSummary } from "./diagnostic";
import "./courseWorkspace.css";

const sections = [
  ["course", "Tổng quan"],
  ["info", "Thông tin học phần"],
  ["lessons", "Chương và bài"],
  ["shelf", "Thư viện", "library"],
  ["diagnostic", "Chẩn đoán", "diagnostic"],
  ["practice", "Luyện tập", "practice"],
  ["wrong", "Sổ sai", "practice"],
  ["reports", "Báo cáo", "practice"],
  ["exams", "Đề thi", "exams"],
  ["studio", "Kho đề và AI", "exams"],
  ["lab", "Phòng thực hành"],
  ["knowledge", "Tra cứu", "knowledge"],
] as const;
export type CoursePage = (typeof sections)[number][0];

export function enabled(c: Course, tool: CourseTool) {
  return (c.profile?.tools ?? tools).includes(tool);
}
export function courseLabel(c: Course) {
  return [c.code || c.name, c.profile?.className, c.term, c.profile?.year]
    .filter(Boolean)
    .join(" · ");
}
export function destinations(c: Course) {
  return sections.filter(([, , tool]) => !tool || enabled(c, tool));
}
export function CourseMenu({
  design,
  course,
  all,
  page,
  go,
  switchTo,
  exit,
  mobile = false,
}: {
  course: Course;
  all: Course[];
  page: string;
  go: (p: CoursePage) => void;
  switchTo: (c: Course) => void;
  exit: () => void;
  design?: Design;
  mobile?: boolean;
}) {
  const defaults = destinations(course);
  const items = design
    ? sorted(
        defaults.map(([id]) => id),
        design.menu,
      )
        .filter((id) => !design.omit.includes(id))
        .map((id) => defaults.find(([key]) => key === id)!)
    : defaults;
  const current = ["edit", "read"].includes(page)
    ? "lessons"
    : page === "quiz"
      ? "practice"
      : page;
  return (
    <nav
      className={mobile ? "courseMobile phone" : "courseSide"}
      aria-label="Điều hướng học phần"
    >
      <button className="outline" onClick={exit}>
        ← Tất cả môn
      </button>
      <select
        aria-label="Chuyển học phần"
        value={course.id}
        onChange={(e) => switchTo(all.find((c) => c.id === e.target.value)!)}
      >
        {all.map((c) => (
          <option key={c.id} value={c.id}>
            {courseLabel(c)}
          </option>
        ))}
      </select>
      {mobile ? (
        <select
          aria-label="Mục học phần"
          value={current}
          onChange={(e) => go(e.target.value as CoursePage)}
        >
          {items.map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
      ) : (
        (design?.menu.length
          ? ["Điều hướng"]
          : ["Học phần", "Học tập", "Ôn tập và thi", "Nguồn"]
        ).map((group, index) => {
          const groupItems = design?.menu.length
            ? items
            : items.filter(([key]) =>
                [
                  ["course", "info"],
                  ["lessons", "shelf", "lab"],
                  [
                    "diagnostic",
                    "practice",
                    "wrong",
                    "reports",
                    "exams",
                    "studio",
                  ],
                  ["knowledge"],
                ][index].includes(key),
              );
          if (!groupItems.length) return null;
          return (
            <details key={group} open>
              <summary className="cap">{group}</summary>
              {groupItems.map(([key, label]) => (
                <button
                  key={key}
                  className={current === key ? "on" : ""}
                  aria-current={current === key ? "page" : undefined}
                  onClick={() => go(key)}
                >
                  {label}
                </button>
              ))}
            </details>
          );
        })
      )}
    </nav>
  );
}

export function CourseDashboard({
  design,
  data,
  course: c,
  go,
  open,
  source,
}: {
  data: Library;
  design: Design;
  course: Course;
  go: (p: CoursePage) => void;
  open: (n: Lesson) => void;
  source: (id: string) => void;
}) {
  const profile = c.profile;
  const stats = courseProgress(data, c);
  const summary = diagnosticSummary(c, data);
  const last = data.notes.find((n) => n.id === data.current);
  const priority =
    data.notes.find((n) => n.id === summary.nextLesson) ??
    data.notes.find((n) => !data.readLessons.includes(n.id));
  const next = last ?? priority ?? data.notes[0];
  const exams =
    profile?.exams
      .filter((e) => e.date)
      .sort((a, b) => a.date.localeCompare(b.date)) ?? [];
  return (
    <div className="courseGrid">
      <Ordered
        d={design}
        ids={["lead", "progress", "priority", "schedule", "docs", "lookup"]}
      >
        <section className="tile courseLead stack">
          <span className="cap">{courseLabel(c)}</span>
          <h1>{c.name}</h1>
          {
            <button className="primary" onClick={() => go("lab")}>
              {subject(c) === "database"
                ? "SQL và chuyên đề IT004"
                : "Thực hành · " + templates[subject(c)].label}
            </button>
          }
          {profile?.teacher && <p>Giảng viên · {profile.teacher}</p>}
          {profile?.goal ? (
            <p>{profile.goal}</p>
          ) : (
            <button className="outline" onClick={() => go("info")}>
              Thêm mục tiêu học tập
            </button>
          )}
          {profile?.example && (
            <details>
              <summary>Ví dụ mở đầu</summary>
              <p>{profile.example}</p>
            </details>
          )}
          <div className="tools">
            <button
              className="primary"
              onClick={() => (next ? open(next) : go("lessons"))}
            >
              {next
                ? (last ? "Học tiếp · " : "Bắt đầu · ") + next.title
                : "Tạo bài đầu tiên"}
            </button>
            <button onClick={() => go("lessons")}>
              {c.chapters.length} chương
            </button>
          </div>
        </section>
        <section className="tile stack">
          <h2>Tiến độ</h2>
          <strong className="coursePercent">{stats.percent}%</strong>
          <progress aria-label="Tiến độ đọc" value={stats.percent} max={100} />
          <p>
            {stats.done}/{stats.total} bài đã đọc
          </p>
          <p>
            {stats.attempted} câu đã thử · {stats.correct} đúng
          </p>
          <p>
            {stats.remembered}/{stats.cards} thẻ đã nhớ
          </p>
        </section>
        <section className="tile stack">
          <h2>Ưu tiên ôn tập</h2>
          {priority ? (
            <button className="highlight" onClick={() => open(priority)}>
              {priority.title}
            </button>
          ) : (
            <p>
              {stats.total ? "Đã đọc hết các bài hiện có." : "Chưa có bài học."}
            </p>
          )}
          {enabled(c, "diagnostic") && (
            <>
              <p>
                {summary.weak.length
                  ? "Cần ôn · " + summary.weak.join(", ")
                  : summary.attempts
                    ? "Chưa phát hiện lỗi trong lần gần nhất."
                    : "Chưa có kết quả chẩn đoán."}
              </p>
              <button className="outline" onClick={() => go("diagnostic")}>
                {c.diagnostic?.draft
                  ? "Tiếp tục chẩn đoán"
                  : "Chẩn đoán năng lực"}
              </button>
            </>
          )}
        </section>
        <section className="tile stack">
          <h2>Lịch thi</h2>
          {exams.length ? (
            exams.map((e) => (
              <p key={e.kind}>
                <strong>{e.kind}</strong> · {e.date.replace("T", " ")}
              </p>
            ))
          ) : (
            <button className="outline" onClick={() => go("info")}>
              Thêm lịch và phạm vi thi
            </button>
          )}
          {enabled(c, "exams") && (
            <>
              <p>
                {stats.latestScore === null
                  ? "Chưa có điểm thi thử"
                  : "Điểm gần nhất · " + stats.latestScore + "/10"}
              </p>
              <button className="highlight" onClick={() => go("exams")}>
                Mở ngân hàng đề
              </button>
            </>
          )}
        </section>
        {enabled(c, "library") && (
          <section className="tile stack">
            <h2>Tài liệu gần đây</h2>
            {data.docs
              .slice(-3)
              .reverse()
              .map((d) => (
                <button key={d.id} onClick={() => source(d.id)}>
                  {d.title} · {d.type}
                </button>
              ))}
            <button className="outline" onClick={() => go("shelf")}>
              Mở thư viện · {data.docs.length}
            </button>
          </section>
        )}
        {enabled(c, "knowledge") && (
          <section className="tile stack">
            <h2>Tra cứu học phần</h2>
            <button onClick={() => go("knowledge")}>
              Tìm trong nguồn của môn
            </button>
            {profile?.notebookUrl && (
              <a
                href={profile.notebookUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                Mở NotebookLM ↗
              </a>
            )}
          </section>
        )}
      </Ordered>
    </div>
  );
}
