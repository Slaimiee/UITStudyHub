import { z } from "zod";

export const toolLabels = {
  diagnostic: "Chẩn đoán",
  practice: "Luyện tập",
  exams: "Thi thử",
  library: "Thư viện",
  knowledge: "Tra cứu",
};
export type CourseTool = keyof typeof toolLabels;
export const tools = Object.keys(toolLabels) as CourseTool[];
export const templates = {
  custom: { label: "Tùy chỉnh", chapters: ["Chương 1"] },
  database: {
    label: "Cơ sở dữ liệu",
    chapters: [
      "Mô hình dữ liệu",
      "Đại số quan hệ",
      "Truy vấn SQL",
      "Chuẩn hóa",
    ],
  },
  programming: {
    label: "Lập trình",
    chapters: ["Nền tảng", "Thuật toán", "Thực hành", "Đồ án"],
  },
  theory: { label: "Lý thuyết", chapters: ["Khái niệm", "Ứng dụng", "Ôn tập"] },
};
const short = z.string().max(180).default("");
const long = z.string().max(4000).default("");
const numeric = (max: number) =>
  z
    .string()
    .max(10)
    .refine(
      (v) => v === "" || (/^\d+(\.\d{1,2})?$/.test(v) && Number(v) <= max),
    )
    .default("");
const kinds = ["Giữa kỳ", "Cuối kỳ", "Thực hành"] as const;
const exam = z.object({
  kind: z.enum(kinds),
  scope: long,
  format: short,
  date: short,
  minutes: numeric(1440),
  allowed: long,
  software: short,
  submission: long,
  notice: long,
  source: long,
  updated: short,
  previous: long,
});
const grade = z.object({
  name: short,
  weight: numeric(100),
  score: numeric(10),
});
export const profileSchema = z.object({
  template: z
    .enum(["custom", "database", "programming", "theory"])
    .default("custom"),
  tools: z
    .array(z.enum(["diagnostic", "practice", "exams", "library", "knowledge"]))
    .max(5)
    .refine((list) => new Set(list).size === list.length)
    .default(() => [...tools]),
  className: short,
  year: short,
  credits: numeric(100),
  teacher: short,
  goal: long,
  example: long,
  syllabus: long,
  notebookUrl: z
    .string()
    .max(2048)
    .refine((raw) => {
      if (!raw) return true;
      try {
        const u = new URL(raw);
        return (
          u.origin === "https://notebooklm.google.com" &&
          !u.username &&
          !u.password
        );
      } catch {
        return false;
      }
    })
    .default(""),
  grades: z
    .array(grade)
    .max(12)
    .default(() => kinds.map((name) => grade.parse({ name }))),
  exams: z
    .array(exam)
    .length(3)
    .refine((rows) => new Set(rows.map((e) => e.kind)).size === 3)
    .default(() => kinds.map((kind) => exam.parse({ kind }))),
});
export type CourseProfile = z.infer<typeof profileSchema>;
export function additionalChapters(
  template: CourseProfile["template"],
  chapters: { name: string }[],
) {
  const names = new Set(chapters.map((c) => c.name.trim().toLowerCase()));
  return templates[template].chapters.filter(
    (c) => !names.has(c.toLowerCase()),
  );
}
export function estimate(grades: CourseProfile["grades"]) {
  const total =
    grades.reduce((sum, row) => sum + Math.round(Number(row.weight) * 100), 0) /
    100;
  const complete =
    total === 100 &&
    grades.every(
      (g) => Number(g.weight) === 0 || (g.score !== "" && g.name.trim() !== ""),
    );
  const score = complete
    ? grades.reduce((sum, g) => sum + Number(g.weight) * Number(g.score), 0) /
      100
    : null;
  return { total, score };
}
export function sameOffering(
  a: { code: string; term: string; profile?: CourseProfile },
  b: { code: string; term: string; profile?: CourseProfile },
) {
  const values = (c: typeof a) =>
    [c.code, c.term, c.profile?.className ?? "", c.profile?.year ?? ""].map(
      (v) => v.trim().normalize().toUpperCase(),
    );
  const target = values(b);
  return values(a).every((v, i) => v === target[i]);
}
