import { z } from "zod";
export const choiceFields = {
  choices: z.array(z.string().trim().min(1).max(1000)).min(2).max(6).optional(),
  correct: z.int().min(0).max(5).optional(),
};
type Key = {
  choices?: string[];
  correct?: number;
  label: string;
  answer: string;
  source: string;
};
export function validChoices(q: Key) {
  if (!q.choices) return q.correct === undefined;
  const normalized = q.choices.map((s) => s.trim().normalize().toLowerCase());
  return (
    normalized.length >= 2 &&
    normalized.length <= 6 &&
    normalized.every(Boolean) &&
    new Set(normalized).size === normalized.length &&
    q.correct !== undefined &&
    Number.isInteger(q.correct) &&
    q.correct >= 0 &&
    q.correct < q.choices.length &&
    q.answer.trim() === q.choices[q.correct].trim()
  );
}
export function gradable(q: Key) {
  return (
    !!q.choices && q.label === "Chính thức" && !!q.source && validChoices(q)
  );
}
const time = z.int().min(0).max(8640000000000000);
export const runSchema = z
  .object({
    id: z.string().min(1).max(180),
    exam: z.string().min(1).max(180),
    startedAt: time,
    duration: z
      .int()
      .positive()
      .max(180 * 60000),
    deadline: time,
    remaining: time,
    submittedAt: time.nullable(),
    paused: z.boolean(),
    index: z.int().nonnegative(),
    answers: z.array(z.int().min(-1).max(5)).min(1),
    causes: z.array(z.string().max(100)),
  })
  .refine(
    (r) =>
      r.answers.length === r.causes.length &&
      r.index < r.answers.length &&
      r.remaining <= r.duration &&
      r.deadline >= r.startedAt &&
      (r.submittedAt === null
        ? r.remaining > 0
        : !r.paused &&
          r.submittedAt >= r.startedAt &&
          r.submittedAt <= r.deadline),
  );
export type Run = z.infer<typeof runSchema>;
type Paper = { id: string; frozen: Key[] };
export function validRun(r: Run, e: Paper) {
  return (
    e.id === r.exam &&
    e.frozen.length === r.answers.length &&
    e.frozen.every((q, i) => gradable(q) && r.answers[i] < q.choices!.length)
  );
}
export function startRun(e: Paper, minutes: number, now = Date.now()): Run {
  if (
    !e.frozen.length ||
    !e.frozen.every(gradable) ||
    !Number.isInteger(minutes) ||
    minutes < 1 ||
    minutes > 180
  )
    throw Error("Đề hoặc thời lượng không hợp lệ.");
  const duration = minutes * 60000;
  return {
    id: crypto.randomUUID(),
    exam: e.id,
    startedAt: now,
    duration,
    deadline: now + duration,
    remaining: duration,
    paused: false,
    index: 0,
    answers: e.frozen.map(() => -1),
    causes: e.frozen.map(() => ""),
    submittedAt: null,
  };
}
export function score(r: Run, e: Paper) {
  return e.frozen.filter((q, i) => gradable(q) && r.answers[i] === q.correct)
    .length;
}
export function remainingMs(r: Run, now = Date.now()) {
  return r.paused || r.submittedAt !== null
    ? r.remaining
    : Math.max(0, Math.min(r.duration, r.deadline - now));
}
export function expire(r: Run, now = Date.now()): Run {
  return r.submittedAt === null && !r.paused && r.deadline <= now
    ? { ...r, submittedAt: r.deadline, remaining: 0 }
    : r;
}
type Action =
  | { kind: "answer"; value: number }
  | { kind: "navigate"; index: number }
  | { kind: "pause" | "resume" | "submit" };
export function advance(r: Run, a: Action, now = Date.now()): Run {
  const latest = expire(r, now);
  if (latest.submittedAt !== null) return latest;
  if (r.paused)
    return a.kind === "resume"
      ? { ...r, paused: false, deadline: now + r.remaining }
      : r;
  const remaining = remainingMs(r, now);
  switch (a.kind) {
    case "pause":
      return { ...r, paused: true, remaining };
    case "submit":
      return { ...r, submittedAt: now, remaining };
    case "navigate":
      return { ...r, index: a.index, remaining };
    case "answer":
      return {
        ...r,
        answers: r.answers.map((v, i) => (i === r.index ? a.value : v)),
        remaining,
      };
    default:
      return r;
  }
}
