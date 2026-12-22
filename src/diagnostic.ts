import { z } from "zod";
import type { Course, Library } from "./study";

const id = z.string().min(1).max(500);
const stamp = z.int().nonnegative().max(8640000000000000);
export const diagnosticItemSchema = z
  .object({
    key: id,
    skill: id,
    lesson: z.string().max(180),
    prompt: z.string().min(1),
    answer: z.string().min(1),
    explain: z.string(),
    source: z.string(),
    choices: z.array(z.string()).max(6),
    correct: z.int().min(-1).max(5),
    response: z.string().max(4000),
    scratch: z.string().max(4000),
    self: z.boolean().optional(),
  })
  .refine((q) =>
    q.choices.length
      ? q.correct >= 0 &&
        q.correct < q.choices.length &&
        (!q.response || q.choices.includes(q.response))
      : q.correct === -1,
  );
export type DiagnosticItem = z.infer<typeof diagnosticItemSchema>;
const draft = z.object({
  started: stamp,
  items: z.array(diagnosticItemSchema).min(1).max(12),
  submitted: stamp.optional(),
});
const run = z.object({
  at: stamp,
  seconds: z.int().nonnegative(),
  items: z.array(diagnosticItemSchema).min(1).max(12),
});
export const diagnosticSchema = z.object({
  courseId: id,
  draft: draft.optional(),
  history: z.array(run),
  priority: z.string().optional(),
  reviewDate: z.string().max(10).optional(),
});
export type DiagnosticState = z.infer<typeof diagnosticSchema>;
export function stateFor(course: Course): DiagnosticState {
  return course.diagnostic?.courseId === course.id
    ? course.diagnostic
    : { courseId: course.id, history: [] };
}
export function outcome(q: DiagnosticItem) {
  if (!q.response.trim()) return undefined;
  return q.correct < 0 ? q.self : q.choices[q.correct] === q.response;
}
export function bank(course: Course, data: Library) {
  const notes = data.notes.filter((n) =>
    course.chapters.some((c) => c.id === n.chapter),
  );
  const groups = new Map<string, DiagnosticItem[]>();
  function add(q: DiagnosticItem) {
    if (!groups.has(q.skill)) groups.set(q.skill, []);
    groups.get(q.skill)!.push(q);
  }
  const base = {
    response: "",
    scratch: "",
    choices: [] as string[],
    correct: -1,
    explain: "",
  };
  for (const n of notes)
    for (const c of n.cards) {
      if (!c.prompt.trim() || !c.answer.trim()) continue;
      add({
        ...base,
        key: "card:" + c.id,
        skill: course.chapters.find((h) => h.id === n.chapter)!.name,
        lesson: n.id,
        prompt: c.prompt,
        answer: c.answer,
        source: "Thẻ · " + n.title,
      });
    }
  for (const q of data.questions) {
    if (q.course !== course.id || !q.answer.trim() || q.label === "Chưa có")
      continue;
    const doc = data.docs.find(
      (d) => d.id === q.source && d.course === course.id,
    );
    const chapter = course.chapters.find((h) => q.chapters.includes(h.id));
    const note =
      notes.find((n) => n.id === doc?.lesson) ??
      notes.find(
        (n) => q.chapters.includes(n.chapter) && n.title === q.topic,
      ) ??
      notes.find((n) => n.chapter === chapter?.id);
    add({
      ...base,
      key: "q:" + q.id,
      skill: q.topic.trim() || chapter?.name || "Tổng hợp",
      lesson: note?.id ?? "",
      prompt: q.prompt,
      answer: q.answer,
      explain: q.solution,
      choices: q.choices ?? [],
      correct: q.correct ?? -1,
      source: q.label + (doc ? " · " + doc.title + " · tr. " + q.page : ""),
    });
  }
  return groups;
}
export function sample(course: Course, data: Library) {
  const state = stateFor(course);
  const groups = [...bank(course, data)];
  const round = state.history.length;
  const rotated = groups
    .slice(round % groups.length)
    .concat(groups.slice(0, round % groups.length));
  rotated.sort(
    ([a], [b]) => Number(b === state.priority) - Number(a === state.priority),
  );
  const items: DiagnosticItem[] = [];
  for (let i = 0; items.length < 12; i++) {
    const prev = items.length;
    for (const [, qs] of rotated)
      if (i < qs.length && items.length < 12)
        items.push(qs[(round + i) % qs.length]);
    if (items.length === prev) break;
  }
  return items;
}
export function finish(state: DiagnosticState): DiagnosticState {
  const d = state.draft;
  if (
    !d?.submitted ||
    !d.items.some((q) => q.response.trim()) ||
    d.items.some((q) => q.response.trim() && outcome(q) === undefined)
  )
    return state;
  return {
    ...state,
    draft: undefined,
    reviewDate: undefined,
    history: [
      ...state.history,
      {
        at: d.submitted,
        seconds: Math.max(0, Math.floor((d.submitted - d.started) / 1000)),
        items: d.items,
      },
    ],
  };
}
export function stats(items: DiagnosticItem[]) {
  const attempted = items.filter((q) => outcome(q) !== undefined).length;
  const correct = items.filter((q) => outcome(q)).length;
  return { attempted, correct };
}
export function diagnosticSummary(course: Course, data: Library) {
  const state = stateFor(course);
  const items = state.history.at(-1)?.items ?? [];
  const misses = items.filter((q) => outcome(q) === false);
  const weak = [...new Set(misses.map((q) => q.skill))];
  const priority = state.priority;
  if (priority)
    weak.sort((a, b) => Number(b === priority) - Number(a === priority));
  const ids = new Set(
    data.notes
      .filter((n) => course.chapters.some((h) => n.chapter === h.id))
      .map((n) => n.id),
  );
  const nextLesson = [
    ...misses.filter((q) => q.skill === priority),
    ...misses,
    ...items.filter((q) => q.skill === priority),
  ].find((q) => ids.has(q.lesson))?.lesson;
  return { ...stats(items), weak, nextLesson, attempts: state.history.length };
}
