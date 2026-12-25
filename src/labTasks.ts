import type { Course } from "./study";
import type { LabRecord } from "./labProgress";
export type LabTask = {
  id: string;
  title: string;
  prompt: string;
  filename: string;
  starter: string;
  expected: string;
  input: string;
  mode: string;
  explanation: string;
};
export function taskKey(kind: string, q: LabTask) {
  return kind + ":" + q.id;
}
export function recordFor(course: Course, kind: string, q: LabTask): LabRecord {
  const id = taskKey(kind, q);
  return (
    course.labs?.find((r) => r.id === id) ?? {
      id,
      draft: "",
      result: "",
      history: [],
    }
  );
}
export function withRecord(course: Course, record: LabRecord): Course {
  return {
    ...course,
    labs: [...(course.labs ?? []).filter((r) => r.id !== record.id), record],
  };
}
export function evaluateLab(record: LabRecord, task: LabTask, self?: boolean) {
  const normalize = (t: string) =>
    t
      .trim()
      .replace(/\r\n?/g, "\n")
      .split("\n")
      .map((s) => s.trimEnd())
      .join("\n");
  if (!record.result.trim()) throw Error("Cần nhập kết quả trước khi lưu.");
  if (!task.expected && self === undefined)
    throw Error("Hãy tự đối chiếu theo tiêu chí.");
  const actual = normalize(record.result),
    expected = normalize(task.expected);
  const passed = task.expected ? actual === expected : !!self;
  const lines = actual.split("\n"),
    ref = expected.split("\n");
  const at =
    Array.from(
      { length: Math.max(lines.length, ref.length) },
      (_, i) => i,
    ).find((i) => lines[i] !== ref[i]) ?? 0;
  const errors = passed
    ? []
    : [
        task.expected
          ? "Khác ở dòng " +
            (at + 1) +
            " · Cần " +
            (ref[at] ?? "(hết dữ liệu)").slice(0, 240) +
            " · Nhận " +
            (lines[at] ?? "(thiếu)").slice(0, 240)
          : "Tự đánh giá · Cần ôn thêm",
      ];
  return {
    ...record,
    history: [
      ...record.history,
      {
        at: Date.now(),
        draft: record.draft,
        result: record.result,
        passed,
        errors,
        version:
          (task.expected ? "So đầu ra" : "Tự đánh giá") +
          " · v1 · " +
          task.title.slice(0, 110),
      },
    ],
  };
}
