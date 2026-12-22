import { z } from "zod";
const short = z.string().max(400),
  text = z.string().max(30000),
  id = short.min(1),
  time = z.int().min(0).max(8640000000000000),
  points = z.number().min(0).max(10).nullable();
const exercise = z.object({
  source: id,
  position: z.int().nonnegative(),
  code: short,
  prompt: text.min(1),
  topic: short,
  format: short,
  answer: text,
  status: short,
  evidence: text,
  options: z.array(text).max(12),
  origin: short,
  solution: text,
  hint1: text,
  hint2: text,
  criteria: z.array(short).max(30),
  weight: z.number().positive().max(100),
  minutes: z.int().min(0).max(1440),
  starter: text,
  refs: z.array(id).optional(),
  level: short.optional(),
  model: short.optional(),
});
export type Exercise = z.infer<typeof exercise>;
export const paperSchema = z.object({
  id,
  title: id,
  minutes: z.int().min(1).max(1440),
  items: z.array(exercise).min(1),
  previous: id.optional(),
  created: time.optional(),
});
export type Paper = z.infer<typeof paperSchema>;
const attempt = z.object({
  id,
  paper: id,
  exam: z.boolean(),
  started: time,
  elapsed: time,
  submitted: time,
  notes: text,
  answers: z.array(
    z.object({
      text,
      points,
      checks: z.array(z.boolean()),
      feedback: text,
      suggestion: points,
      comment: text,
    }),
  ),
});
export type Attempt = z.infer<typeof attempt>;
export const studioSchema = z
  .object({ papers: z.array(paperSchema), runs: z.array(attempt) })
  .refine((s) => {
    const byId = new Map(s.papers.map((p) => [p.id, p]));
    return (
      byId.size === s.papers.length &&
      new Set(s.runs.map((r) => r.id)).size === s.runs.length &&
      s.runs.every((r) => {
        const p = byId.get(r.paper);
        return (
          p &&
          p.items.length === r.answers.length &&
          (!r.submitted || !r.started) &&
          r.answers.every(
            (a, i) => a.checks.length === p.items[i].criteria.length,
          )
        );
      })
    );
  });
export type Studio = z.infer<typeof studioSchema>;
export function begin(paper: Paper, exam: boolean, now = Date.now()): Attempt {
  return {
    id: crypto.randomUUID(),
    paper: paper.id,
    exam,
    started: now,
    elapsed: 0,
    submitted: 0,
    notes: "",
    answers: paper.items.map((item) => ({
      text: "",
      points: null,
      feedback: "",
      comment: "",
      checks: item.criteria.map(() => false),
      suggestion: null,
    })),
  };
}
export function elapsedMs(run: Attempt, _paper: Paper, now: number) {
  return run.elapsed + (run.started ? Math.max(0, now - run.started) : 0);
}
export function pause(run: Attempt, paper: Paper, now: number) {
  return run.exam || run.submitted
    ? run
    : { ...run, started: 0, elapsed: elapsedMs(run, paper, now) };
}
export function resume(run: Attempt, _paper: Paper, now: number) {
  return run.submitted || run.started ? run : { ...run, started: now };
}
const norm = (s: string) =>
  s.trim().normalize().replace(/\s+/g, " ").toLowerCase();
function key(q: Exercise, v: string, official = false) {
  const t = norm(v);
  if (q.options.length) {
    const matching = q.options.map(norm);
    if (new Set(matching).size !== matching.length) return null;
    if (official && q.status === "Chính thức" && matching.includes(t))
      return String(matching.indexOf(t));
    const i = /^[a-l]$/.test(t)
      ? t.charCodeAt(0) - 97
      : q.options.findIndex((x) => norm(x) === t);
    return i >= 0 && i < q.options.length ? String(i) : null;
  }
  if (q.format === "Bài tính" && /^[+-]?\d+(?:[.,]\d+)?$/.test(t)) {
    const [whole, frac = ""] = t
      .replace(/^[+-]/, "")
      .replace(",", ".")
      .split(".");
    const canonical =
      (whole.replace(/^0+(?=\d)/, "") || "0") + "." + frac.replace(/0+$/, "");
    return (t.startsWith("-") && canonical !== "0." ? "-" : "") + canonical;
  }
  return null;
}
export function submit(run: Attempt, paper: Paper, now: number): Attempt {
  if (run.submitted) return run;
  return {
    ...run,
    elapsed: elapsedMs(run, paper, now),
    started: 0,
    submitted: now,
    answers: run.answers.map((a, i) => {
      const q = paper.items[i];
      const correct = key(q, q.answer, true),
        given = key(q, a.text);
      if (
        !["Chính thức", "Đã kiểm chứng"].includes(q.status) ||
        !q.evidence.trim() ||
        correct === null ||
        given === null
      )
        return { ...a, points: null };
      return { ...a, points: given === correct ? 10 : 0 };
    }),
  };
}
export function score(run: Attempt, paper: Paper) {
  if (!run.submitted || run.answers.some((a) => a.points === null)) return null;
  return (
    Math.round(
      (100 *
        run.answers.reduce(
          (s, a, i) => s + a.points! * paper.items[i].weight,
          0,
        )) /
        paper.items.reduce((s, q) => s + q.weight, 0),
    ) / 100
  );
}
export function weaknesses(studio: Studio) {
  const last = new Map<string, Exercise>();
  for (const run of [...studio.runs].sort(
    (a, b) => a.submitted - b.submitted,
  )) {
    if (!run.submitted) continue;
    const p = studio.papers.find((p) => p.id === run.paper)!;
    run.answers.forEach((a, i) => {
      if (a.points === null) return;
      const item = p.items[i],
        key = item.source + "|" + item.code + "|" + item.prompt;
      if (a.points < 10) last.set(key, item);
      else last.delete(key);
    });
  }
  return [...last.values()];
}
