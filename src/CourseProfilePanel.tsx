import { useState } from "react";
import type { Course } from "./study";
import {
  estimate,
  profileSchema,
  templates,
  type CourseProfile,
} from "./courseProfile";
import "./courseProfile.css";

type Exam = CourseProfile["exams"][number];
const fields: [Exclude<keyof Exam, "kind">, string, string][] = [
  ["scope", "Nội dung thi", "area"],
  ["format", "Hình thức thi", "text"],
  ["date", "Lịch thi (giờ địa phương)", "datetime-local"],
  ["minutes", "Thời lượng (phút)", "number"],
  ["allowed", "Tài liệu được phép sử dụng", "area"],
  ["software", "Phần mềm", "text"],
  ["submission", "Cách nộp bài", "area"],
  ["notice", "Thông báo quan trọng", "area"],
  ["source", "Nguồn xác nhận", "area"],
  ["updated", "Ngày cập nhật", "date"],
];
export function CourseProfilePanel({
  course,
  onChange,
}: {
  course: Course;
  onChange: (next: CourseProfile) => void;
}) {
  const [draft, setDraft] = useState(
    () => course.profile ?? profileSchema.parse({}),
  );
  const [status, tell] = useState("");
  const { total, score } = estimate(draft.grades);
  function update(part: Partial<CourseProfile>) {
    setDraft({ ...draft, ...part });
    tell("Có thay đổi chưa lưu.");
  }
  function changeExam(index: number, key: keyof Exam, value: string) {
    update({
      exams: draft.exams.map((row, i) =>
        i === index ? { ...row, [key]: value } : row,
      ),
    });
  }
  return (
    <form
      className="stack courseProfile"
      onSubmit={(e) => {
        e.preventDefault();
        const result = profileSchema.safeParse({
          ...draft,
          notebookUrl: draft.notebookUrl.trim(),
        });
        if (!result.success) {
          tell(
            result.error.issues[0]?.path[0] === "notebookUrl"
              ? "Chỉ nhận liên kết HTTPS từ notebooklm.google.com."
              : "Kiểm tra số tín chỉ, thời lượng, trọng số và điểm.",
          );
          return;
        }
        onChange(result.data);
        setDraft(result.data);
        tell("Đã cập nhật học phần.");
      }}
    >
      <section className="tile stack">
        <h2>Thông tin học phần</h2>
        <p>
          {[
            course.code,
            course.name,
            draft.className,
            course.term,
            draft.year,
            templates[draft.template].label,
          ]
            .filter(Boolean)
            .join(" · ")}
        </p>
        <div className="courseFields">
          <label>
            Số tín chỉ
            <input
              type="number"
              min={0}
              max={100}
              step="0.5"
              value={draft.credits}
              onChange={(e) => update({ credits: e.target.value })}
            />
          </label>
          <label>
            Giảng viên
            <input
              maxLength={180}
              value={draft.teacher}
              onChange={(e) => update({ teacher: e.target.value })}
            />
          </label>
        </div>
        {(
          [
            ["goal", "Mục tiêu học tập"],
            ["example", "Ví dụ mở đầu"],
            ["syllabus", "Đề cương môn học"],
          ] as const
        ).map(([key, label]) => (
          <label key={key}>
            {label}
            <textarea
              rows={3}
              value={draft[key]}
              maxLength={4000}
              onChange={(e) => update({ [key]: e.target.value })}
            />
          </label>
        ))}
        <label>
          Liên kết NotebookLM của môn
          <input
            type="url"
            maxLength={2048}
            placeholder="https://notebooklm.google.com/…"
            value={draft.notebookUrl}
            onChange={(e) => update({ notebookUrl: e.target.value })}
          />
        </label>
        {course.profile?.notebookUrl && (
          <a
            href={course.profile.notebookUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            Mở NotebookLM trong thẻ mới
          </a>
        )}
      </section>
      <section className="tile stack">
        <h2>Công thức tính điểm</h2>
        <p>
          Nhập trọng số theo đề cương và điểm đã có hoặc dự kiến trên thang 10.
          Để trống trọng số nếu không tính thành phần đó.
        </p>
        {draft.grades.map((g, i) => (
          <div className="courseGrade" key={i}>
            {(["name", "weight", "score"] as const).map((key) => (
              <label key={key}>
                {key === "name"
                  ? "Thành phần " + (i + 1)
                  : key === "weight"
                    ? "Trọng số (%)"
                    : "Điểm / 10"}
                <input
                  {...(key === "name"
                    ? { type: "text", maxLength: 180 }
                    : {
                        type: "number",
                        min: 0,
                        step: 0.01,
                        max: key === "score" ? 10 : 100,
                      })}
                  value={g[key]}
                  onChange={(e) =>
                    update({
                      grades: draft.grades.map((row, j) =>
                        i === j ? { ...row, [key]: e.target.value } : row,
                      ),
                    })
                  }
                />
              </label>
            ))}
            <button
              type="button"
              className="outline"
              aria-label={"Bỏ thành phần " + (i + 1)}
              onClick={() =>
                update({ grades: draft.grades.filter((_, j) => i !== j) })
              }
            >
              Bỏ
            </button>
          </div>
        ))}
        <div className="tools">
          <button
            type="button"
            className="outline"
            disabled={draft.grades.length >= 12}
            onClick={() =>
              update({
                grades: [...draft.grades, { name: "", score: "", weight: "" }],
              })
            }
          >
            Thêm thành phần
          </button>
        </div>
        <p>
          {draft.grades
            .filter((g) => Number(g.weight) > 0)
            .map((g) => (g.name || "?") + " × " + g.weight + "%")
            .join(" + ")}
        </p>
        <output>
          {total !== 100
            ? "Tổng trọng số " + total + "%. Cần đủ 100% để ước tính."
            : score === null
              ? "Điền tên và điểm của từng thành phần có trọng số."
              : "Điểm dự kiến " + score.toFixed(2) + " / 10"}
        </output>
      </section>
      <section className="tile stack">
        <h2>Phạm vi thi</h2>
        {draft.exams.map((exam, i) => (
          <details key={exam.kind} className="case">
            <summary>
              {exam.kind}
              {exam.date && " · " + exam.date.replace("T", " ")}
            </summary>
            <div className="courseFields">
              {fields.map(([key, label, type]) => {
                const props = {
                  value: exam[key],
                  onChange: (e: { target: { value: string } }) =>
                    changeExam(i, key, e.target.value),
                };
                return (
                  <label key={key}>
                    {label}
                    {type === "area" ? (
                      <textarea {...props} maxLength={4000} rows={2} />
                    ) : (
                      <input
                        {...props}
                        type={type}
                        maxLength={180}
                        min={type === "number" ? 1 : undefined}
                        max={type === "number" ? 1440 : undefined}
                      />
                    )}
                  </label>
                );
              })}
            </div>
            <label className="coursePast">
              Đề cũ để tham khảo · Không áp dụng làm quy định kỳ này
              <textarea
                value={exam.previous}
                rows={2}
                maxLength={4000}
                onChange={(e) => changeExam(i, "previous", e.target.value)}
              />
            </label>
          </details>
        ))}
      </section>
      <div className="tools">
        <button className="primary">Lưu học phần</button>
        <span role="status">{status}</span>
      </div>
    </form>
  );
}
