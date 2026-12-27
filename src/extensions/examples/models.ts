import { z } from "zod";

// Dates stay in the learner's local calendar, including changes of year and DST.
const pad = (v: number) => String(v).padStart(2, "0");
export function localDay(date: Date) {
  return [
    date.getFullYear(),
    pad(date.getMonth() + 1),
    pad(date.getDate()),
  ].join("-");
}
export function weekDays(day: string, offset = 0) {
  const cursor = new Date(day + "T12:00");
  cursor.setDate(cursor.getDate() - ((cursor.getDay() + 6) % 7) + 7 * offset);
  return Array.from({ length: 7 }, () => {
    const value = localDay(cursor);
    cursor.setDate(cursor.getDate() + 1);
    return value;
  });
}
export const kinds = ["Lịch học", "Lịch thi", "Ôn tập", "Hạn nộp"] as const;
export const dateSchema = z
  .string()
  .regex(/^(?:19|20|21)\d{2}-\d{2}-\d{2}$/)
  .refine((date) => date === localDay(new Date(date + "T12:00")));
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
export const eventSchema = z
  .strictObject({
    id: z.string().min(1).max(64),
    title: z.string().trim().min(1).max(90),
    day: dateSchema,
    time,
    end: time,
    kind: z.enum(kinds),
    course: z.string().max(60),
    reminder: z.int().min(0).max(10080).nullable(),
    done: z.boolean(),
  })
  .refine((e) => e.time < e.end || (e.kind === "Hạn nộp" && e.time === e.end));
export type StudyEvent = z.infer<typeof eventSchema>;
export const eventList = z
  .array(eventSchema)
  .max(360)
  .refine((events) => new Set(events.map((e) => e.id)).size === events.length);
export const plannerConfig = z.strictObject({
  events: eventList.optional(),
  reminder: z.int().min(0).max(10080).optional(),
});
export function sortEvents(events: StudyEvent[]) {
  return [...events].sort((a, b) =>
    (a.day + a.time).localeCompare(b.day + b.time),
  );
}
export function overlaps(a: StudyEvent, b: StudyEvent) {
  return (
    a.id !== b.id &&
    a.day === b.day &&
    !a.done &&
    !b.done &&
    a.time < b.end &&
    b.time < a.end
  );
}
export function alerts(events: StudyEvent[], now: number) {
  return sortEvents(
    events.filter((e) => {
      if (e.done || e.reminder === null) return false;
      const start = new Date(e.day + "T" + e.time).valueOf();
      const end = new Date(e.day + "T" + e.end).valueOf();
      return (
        now >= start - e.reminder * 60000 &&
        (now < end + 60000 || e.kind === "Hạn nộp")
      );
    }),
  );
}

export const processSchema = z.strictObject({
  name: z
    .string()
    .trim()
    .regex(/^[A-Za-z][\w-]{0,7}$/),
  arrival: z.int().min(0).max(120),
  burst: z.int().min(1).max(60),
});
export const workloadSchema = z.strictObject({
  quantum: z.int().min(1).max(30),
  processes: z
    .array(processSchema)
    .min(1)
    .max(8)
    .refine((rows) => new Set(rows.map((p) => p.name)).size === rows.length),
});
export type Workload = z.infer<typeof workloadSchema>;
export type Slice = {
  name: string | null;
  start: number;
  end: number;
  queue: string[];
};
export function simulate(input: Workload) {
  const { processes, quantum } = workloadSchema.parse(input);
  const rows = processes.map((p) => ({
    ...p,
    remaining: p.burst,
    completion: 0,
    first: -1,
  }));
  const pending = [...rows].sort((a, b) => a.arrival - b.arrival);
  const queue: typeof rows = [];
  const slices: Slice[] = [];
  let clock = 0;
  function admit() {
    while (pending.length && pending[0].arrival <= clock)
      queue.push(pending.shift()!);
  }
  while (pending.length || queue.length) {
    admit();
    if (!queue.length) {
      const end = pending[0].arrival;
      slices.push({ name: null, start: clock, end, queue: [] });
      clock = end;
      continue;
    }
    const active = queue.shift()!;
    const duration = Math.min(quantum, active.remaining);
    if (active.first < 0) active.first = clock;
    const start = clock;
    clock += duration;
    active.remaining -= duration;
    // Arrivals at the end of a slice precede requeueing the interrupted process.
    admit();
    if (active.remaining > 0) queue.push(active);
    else active.completion = clock;
    slices.push({
      name: active.name,
      start,
      end: clock,
      queue: queue.map((p) => p.name),
    });
  }
  const results = rows.map(({ name, arrival, burst, completion, first }) => ({
    name,
    completion,
    turnaround: completion - arrival,
    waiting: completion - arrival - burst,
    response: first - arrival,
  }));
  const meanWaiting =
    results.reduce((a, r) => a + r.waiting, 0) / results.length;
  return { slices, results, meanWaiting, clock };
}
export const answerMatches = (answer: string, expected: number) => {
  const v = answer.trim().replace(",", ".");
  return (
    /^\d+(\.\d+)?$/.test(v) && Math.abs(Number(v) - expected) <= 0.00500001
  );
};
