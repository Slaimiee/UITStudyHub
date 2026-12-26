import {
  runSchema,
  choiceFields,
  validRun,
  validChoices,
  type Run,
} from "./mock";
import { taskSchema, type Task } from "./practice";
import { z } from "zod";
import type { Course, Lesson } from "./study";

export const MiB = 1024 * 1024,
  fileLimit = 64 * MiB,
  bucketLimit = 256 * MiB;
const id = z.string().min(1).max(180);
const text = z.string().trim().min(1).max(400);
const ref = z.string().max(180);
export function safeUrl(raw: string) {
  try {
    const u = new URL(raw);
    return (
      u.protocol === "https:" && !u.username && !u.password && !!u.hostname
    );
  } catch {
    return false;
  }
}
export const kinds = [
  "Văn bản",
  "PDF",
  "Word",
  "PowerPoint",
  "Ảnh",
  "Âm thanh",
  "Video",
  "Liên kết",
] as const;
export const digest = z.string().regex(/^[0-9a-f]{64}$/);
const extensions: Record<string, [(typeof kinds)[number], string]> = {
  pdf: ["PDF", "application/pdf"],
  doc: ["Word", "application/msword"],
  docx: [
    "Word",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ],
  ppt: ["PowerPoint", "application/vnd.ms-powerpoint"],
  pptx: [
    "PowerPoint",
    "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  ],
  jpg: ["Ảnh", "image/jpeg"],
  jpeg: ["Ảnh", "image/jpeg"],
  png: ["Ảnh", "image/png"],
  webp: ["Ảnh", "image/webp"],
  mp3: ["Âm thanh", "audio/mpeg"],
  wav: ["Âm thanh", "audio/wav"],
  m4a: ["Âm thanh", "audio/mp4"],
  mp4: ["Video", "video/mp4"],
};
for (const ext of "txt md markdown csv tsv tex log sql py ipynb sh java cs cpp cc cxx h hpp c js mjs ts tsx jsx go rs php rb r html htm xml json yaml yml css xaml asm kt swift srt vtt".split(
  " ",
))
  extensions[ext] = ["Văn bản", "text/plain"];
export function fileFormat(name: string) {
  const ext = name.toLowerCase().split(".").pop()!;
  if (
    !Object.hasOwn(extensions, ext) ||
    !name.includes(".") ||
    name.length > 255 ||
    /[\\/\u0000-\u001f]/.test(name)
  )
    throw Error("Tên hoặc định dạng không được hỗ trợ.");
  const [type, mime] = extensions[ext];
  return { type, mime, ext };
}
const resource = z
  .object({
    id,
    course: id,
    lesson: ref,
    title: text,
    source: text,
    rights: z.enum(["Cá nhân", "Được phép sử dụng", "Đã công bố"]),
    type: z.enum(kinds),
    hash: z.union([digest, z.literal("")]),
    size: z.int().min(0).max(fileLimit),
    name: z.string().max(255),
    url: z.string().max(4096),
    page: z.int().min(1).max(100000),
    start: z.int().min(0),
    end: z.int().min(0),
    resume: z.int().min(0),
    index: z
      .object({
        version: id,
        position: z.int().nonnegative().optional(),
        kind: text,
        stale: z.boolean().optional(),
        segments: z
          .array(
            z.object({
              text: z.string().min(1).max(1000000),
              page: z.int().positive().optional(),
              slide: z.int().positive().optional(),
              seconds: z.int().nonnegative().optional(),
              section: z.string().max(400).optional(),
            }),
          )
          .min(1),
      })
      .optional(),
    memo: z.string().max(10000),
  })
  .refine((r) => !r.index || (r.index.position ?? 0) < r.index.segments.length)
  .refine((r) =>
    r.hash
      ? !!r.size && !r.url && !!r.name && r.type !== "Liên kết"
      : !r.size && r.type === "Liên kết" && safeUrl(r.url),
  )
  .refine((r) => !r.hash || fileFormat(r.name).type === r.type)
  .refine((r) => !r.end || r.end > r.start);
export type Resource = z.infer<typeof resource>;
const question = z
  .object({
    id,
    course: id,
    ...choiceFields,
    code: z.string().trim().max(180).optional(),
    prompt: text,
    answer: z.string().max(10000),
    solution: z.string().max(10000),
    chapters: z.array(id),
    label: z.enum(["Chưa có", "Tham khảo", "Chính thức"]),
    source: ref,
    page: z.int().min(1),
    topic: z.string().max(180),
  })
  .refine(validChoices)
  .refine((q) => (q.label === "Chưa có" ? !q.answer.trim() : !!q.answer.trim()))
  .refine((q) => q.label !== "Chính thức" || !!q.source);
export type Question = z.infer<typeof question>;
const exam = z.object({
  id,
  course: id,
  title: text,
  category: text,
  group: text,
  term: text,
  source: ref,
  questions: z.array(id),
  frozen: z.array(question),
});
export type Exam = z.infer<typeof exam>;
export type Extra = {
  runs: Run[];
  tasks: Task[];
  readLessons: string[];
  docs: Resource[];
  questions: Question[];
  exams: Exam[];
};
export function parseExtra(
  raw: unknown,
  courses: Course[],
  notes: Lesson[],
): Extra {
  const data = z
    .object({
      docs: z.array(resource),
      questions: z.array(question),
      exams: z.array(exam),
      runs: z.array(runSchema),
      tasks: z.array(taskSchema),
      readLessons: z.array(id),
    })
    .parse(raw);
  const byCourse = new Map(
    courses.map((c) => [c.id, new Set(c.chapters.map((h) => h.id))]),
  );
  const chapters = new Map(notes.map((n) => [n.id, n.chapter]));
  const docs = new Map(data.docs.map((d) => [d.id, d]));
  const qs = new Map(data.questions.map((q) => [q.id, q]));
  function check(valid: unknown) {
    if (!valid) throw Error("Tham chiếu sai, trùng mã hoặc khác môn học.");
  }
  check(
    docs.size === data.docs.length &&
      qs.size === data.questions.length &&
      new Set(data.exams.map((e) => e.id)).size === data.exams.length,
  );
  const unique = new Map<string, Resource>();
  for (const d of data.docs) {
    check(
      byCourse.has(d.course) &&
        (!d.lesson ||
          byCourse.get(d.course)?.has(chapters.get(d.lesson) ?? "")),
    );
    if (d.hash) {
      const prev = unique.get(d.hash);
      check(!prev || (prev.size === d.size && prev.type === d.type));
      unique.set(d.hash, d);
    }
  }
  if (import.meta.env?.MODE !== "desktop")
    check([...unique.values()].reduce((n, d) => n + d.size, 0) <= bucketLimit);
  for (const q of data.questions.concat(data.exams.flatMap((e) => e.frozen))) {
    check(
      byCourse.has(q.course) &&
        q.chapters.every((h) => byCourse.get(q.course)?.has(h)) &&
        (!q.source || docs.get(q.source)?.course === q.course),
    );
  }
  for (const e of data.exams) {
    check(
      byCourse.has(e.course) &&
        (!e.source || docs.get(e.source)?.course === e.course) &&
        new Set(e.questions).size === e.questions.length &&
        e.questions.every((q) => qs.get(q)?.course === e.course),
    );
    check(
      !e.frozen.length ||
        (e.frozen.length === e.questions.length &&
          e.frozen.every(
            (q, i) => q.id === e.questions[i] && q.course === e.course,
          )),
    );
  }

  check(
    new Set(data.readLessons).size === data.readLessons.length &&
      data.readLessons.every((id) => chapters.has(id)),
  );
  const papers = new Map(data.exams.map((e) => [e.id, e]));
  const runs = new Map(data.runs.map((r) => [r.id, r]));
  check(
    runs.size === data.runs.length &&
      new Set(data.tasks.map((t) => t.id)).size === data.tasks.length,
  );
  check(data.runs.filter((r) => r.submittedAt === null).length <= 1);
  for (const r of data.runs) {
    const paper = papers.get(r.exam);
    check(paper && validRun(r, paper));
  }
  for (const { review, course } of data.tasks) {
    if (course !== undefined)
      check(
        byCourse.has(course) &&
          (!review || papers.get(review.exam)?.course === course),
      );
    if (!review) continue;
    const r = runs.get(review.run);
    const items = papers.get(review.exam)?.frozen;
    check(
      r &&
        r.exam === review.exam &&
        r.submittedAt !== null &&
        items?.some(
          (q, i) => q.id === review.question && q.correct !== r.answers[i],
        ),
    );
  }
  return data;
}
export function usesDocument(data: Extra, id: string) {
  return (
    data.questions.some((q) => q.source === id) ||
    data.exams.some(
      (e) => e.source === id || e.frozen.some((q) => q.source === id),
    )
  );
}
export function estimate(gb: number, a: number, b: number, rate = 0.0185) {
  return (
    Math.max(0, Math.ceil(gb) - 10) * rate +
    Math.max(0, Math.ceil(a / 1e6) - 1) * 4.5 +
    Math.max(0, Math.ceil(b / 1e6) - 10) * 0.36
  );
}
export function threshold(percent: number) {
  return [100, 90, 75, 50].find((x) => percent >= x) ?? 0;
}
