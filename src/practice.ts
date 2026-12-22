import { z } from "zod";
import type { Card, Library, Lesson } from "./study";
import type { Question } from "./resources";

const key = z.string().min(1).max(180);
const time = z.int().nonnegative().max(8640000000000000);
export const taskSchema = z.object({
  id: key,
  course: key.optional(),
  title: z.string().trim().min(1).max(400),
  due: time,
  done: z.boolean(),
  review: z
    .object({
      exam: key,
      question: key,
      run: key,
      attempts: z.array(z.object({ at: time, remembered: z.boolean() })),
    })
    .optional(),
});
export type Task = z.infer<typeof taskSchema>;
type Attempts = Card["attempts"];
const intervals = [1, 3, 7, 14, 30];
export function nextReview(history: Attempts) {
  const last = history.at(-1);
  if (!last) return 0;
  if (!last.remembered) return last.at + 10 * 60_000;
  let streak = 1;
  while (streak < intervals.length && history.at(-streak - 1)?.remembered)
    streak++;
  return last.at + intervals[streak - 1] * 86400000;
}
type Source =
  | { kind: "card"; note: Lesson; card: Card }
  | {
      kind: "exam";
      exam: string;
      run: string;
      question: Question;
      record?: Task;
    };
export type Item = {
  source: Source;
  id: string;
  due: number;
  title: string;
  context: string;
  minutes: number;
};
export function reviewItems(data: Library) {
  const items: Item[] = [];
  const courses = new Map(
    data.courses.filter((c) => !c.archived).map((c) => [c.id, c]),
  );
  const chapters = new Map(
    [...courses.values()].flatMap((c) =>
      c.chapters.map((h) => [h.id, c] as const),
    ),
  );
  for (const note of data.notes) {
    const course = chapters.get(note.chapter);
    if (!course) continue;
    for (const card of note.cards)
      items.push({
        source: { kind: "card", note, card },
        id: JSON.stringify(["card", card.id]),
        due: nextReview(card.attempts),
        title: card.prompt,
        context: (course.code || course.name) + " · " + note.title,
        minutes: 1,
      });
  }
  const latest = new Map<string, Library["runs"][number]>();
  for (const run of data.runs) {
    if (
      run.submittedAt !== null &&
      run.submittedAt >= (latest.get(run.exam)?.submittedAt ?? 0)
    )
      latest.set(run.exam, run);
  }
  const records = new Map(
    data.tasks
      .filter((t) => t.review)
      .map((t) => [JSON.stringify([t.review!.run, t.review!.question]), t]),
  );
  for (const exam of data.exams) {
    const run = latest.get(exam.id),
      course = courses.get(exam.course);
    if (!run || !course) continue;
    exam.frozen.forEach((question, i) => {
      if (
        question.correct === undefined ||
        !question.choices ||
        run.answers[i] === question.correct
      )
        return;
      const id = JSON.stringify([run.id, question.id]),
        record = records.get(id);
      items.push({
        id,
        source: { kind: "exam", exam: exam.id, question, run: run.id, record },
        title: question.prompt,
        due: nextReview(record?.review?.attempts ?? []) || run.submittedAt!,
        context:
          (course.code || course.name) +
          " · " +
          exam.title +
          " · Câu " +
          (i + 1),
        minutes: 2,
      });
    });
  }
  return items.sort((a, b) => (a.due || Infinity) - (b.due || Infinity));
}
export function dueCount(data: Library, now = Date.now()) {
  return (
    reviewItems(data).filter((i) => i.due <= now).length +
    data.tasks.filter((t) => !t.done && !t.review && t.due <= now).length
  );
}
export function session(items: Item[], minutes: number) {
  const chosen: Item[] = [];
  for (const item of items) {
    if (item.minutes > minutes) continue;
    chosen.push(item);
    minutes -= item.minutes;
    if (minutes <= 0) break;
  }
  return chosen;
}
export function markExam(
  data: Library,
  source: Extract<Source, { kind: "exam" }>,
  answer: number,
  id: string,
  at = Date.now(),
): Library {
  const { question, exam, run, record } = source;
  const remembered = answer === question.correct;
  const attempts = [...(record?.review?.attempts ?? []), { at, remembered }];
  const task: Task = {
    id: record?.id ?? id,
    title: question.prompt,
    due: nextReview(attempts),
    done: remembered,
    review: { exam, run, question: question.id, attempts },
  };
  return {
    ...data,
    tasks: [...data.tasks.filter((t) => t.id !== task.id), task],
  };
}
