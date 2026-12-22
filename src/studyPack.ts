import { z } from "zod";
import { diagnosticItemSchema } from "./diagnostic";
import { paperSchema } from "./paper";
const text = z.string().min(1).max(50000);
const exercise = z.object({
  id: text,
  group: text,
  prompt: text,
  answer: text,
  expected: text,
  ordered: z.boolean(),
});
type SqlExercise = z.infer<typeof exercise>;
export const packSchema = z
  .object({
    attributes: z.string().regex(/^[A-Z]{1,26}$/),
    deps: z.array(z.tuple([text, z.string().length(1)])).max(100),
    impact: z.array(z.array(text).length(4)),
    version: z.literal(1),
    code: z.literal("IT004"),
    schemaSql: text,
    dataSql: text,
    testSql: text,
    blankSql: text,
    sqlTables: z.array(z.object({ name: text, keys: text, tsv: text })).min(1),
    sqlExercises: z.array(exercise).length(21),
    diagnostic: z.array(diagnosticItemSchema).length(4),
    theoryTopics: z
      .array(z.object({ title: text, source: text, text, example: text }))
      .min(1),
    papers: z.array(paperSchema).length(4),
  })
  .refine(
    (p) =>
      new Set(p.papers.map((t) => t.id)).size === 4 &&
      p.papers.every(
        (paper, i) =>
          paper.id.startsWith("it004-") &&
          paper.items.every((q) => q.position === i),
      ) &&
      new Set(p.sqlExercises.map((x) => x.id)).size === 21 &&
      p.diagnostic.every(
        (q) =>
          !q.response &&
          q.correct >= 0 &&
          q.answer === q.choices[q.correct] &&
          p.theoryTopics.some((t) => t.title === q.skill),
      ),
  );
export type StudyPack = z.infer<typeof packSchema>;

function counts(rows: string[]) {
  const result = new Map<string, number>();
  for (const row of rows) result.set(row, (result.get(row) ?? 0) + 1);
  return result;
}

export function compareTsv(exercise: SqlExercise, actual: string) {
  const [header, ...rows] = exercise.expected.split("\n");
  const [given, ...values] = actual
    .replace(/^\uFEFF/, "")
    .replace(/\r\n?/g, "\n")
    .replace(/\n$/, "")
    .split("\n");
  const errors: string[] = [];
  const show = (s: string) => JSON.stringify(s.slice(0, 120));
  if (given !== header)
    errors.push(
      `Tên hoặc thứ tự cột sai. Cần ${show(header)}, nhận ${show(given)}.`,
    );
  if (rows.length !== values.length)
    errors.push(`Cần ${rows.length} dòng, nhận ${values.length}.`);
  const required = counts(rows);
  const received = counts(values);
  for (const row of new Set([...required.keys(), ...received.keys()])) {
    const expected = required.get(row) ?? 0;
    const found = received.get(row) ?? 0;
    if (expected !== found)
      errors.push(`Dòng ${show(row)} cần ${expected} lần, nhận ${found}.`);
    if (errors.length >= 8) break;
  }
  if (exercise.ordered && !errors.length) {
    const i = rows.findIndex((row, i) => row !== values[i]);
    if (i >= 0)
      errors.push(
        `Sai thứ tự ở dòng ${i + 1}. Cần ${show(rows[i])}, nhận ${show(values[i])}.`,
      );
  }
  return { ok: !errors.length, errors };
}
export function closure(seed: string, pack: StudyPack) {
  const result = new Set(seed);
  const steps: string[] = [];
  let size;
  do {
    size = result.size;
    for (const [left, right] of pack.deps) {
      if ([...left].every((x) => result.has(x)) && !result.has(right)) {
        result.add(right);
        steps.push(left + " → " + right);
      }
    }
  } while (size !== result.size);
  return { value: [...result].sort().join(""), steps };
}
export function classify(seed: string, pack: StudyPack) {
  if (closure(seed, pack).value.length !== pack.attributes.length)
    return "Chưa phải siêu khóa";
  return [...seed].some(
    (x) =>
      closure(seed.replace(x, ""), pack).value.length ===
      pack.attributes.length,
  )
    ? "Siêu khóa còn thuộc tính thừa"
    : "Khóa ứng viên";
}
