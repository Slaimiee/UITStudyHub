import { test, expect } from "vitest";
import { blank, type Course, type Library } from "./study";
import {
  sample,
  stateFor,
  diagnosticSchema,
  diagnosticSummary,
  finish,
  outcome,
  stats,
} from "./diagnostic";
function make(id: string): Course {
  return {
    id,
    code: "IT004",
    term: id,
    name: "CSDL",
    archived: false,
    chapters: [{ id, name: "SQL" }],
  };
}
const a = make("2026"),
  b = make("2027");
const data: Library = {
  ...blank,
  courses: [a, b],
  notes: [a, b].map((c) => ({
    id: "note" + c.id,
    chapter: c.id,
    title: "lesson",
    body: "",
    position: 0,
    cards: [
      {
        id: "same",
        answer: "answer " + c.id,
        prompt: "SQL " + c.id,
        attempts: [],
      },
    ],
  })),
  questions: [a, b].map((c) => ({
    id: "same",
    course: c.id,
    topic: "Keys",
    chapters: [c.id],
    source: "",
    page: 1,
    prompt: "Key " + c.id,
    choices: ["A", "B"],
    correct: 1,
    answer: "B",
    solution: "ok",
    label: "Tham khảo",
  })),
};
test("isolate matching course and question codes, include each skill", () => {
  expect(sample(a, data).map((q) => q.prompt)).toEqual([
    "SQL 2026",
    "Key 2026",
  ]);
  expect(sample(b, data).map((q) => q.prompt)).toEqual([
    "SQL 2027",
    "Key 2027",
  ]);
  expect(sample(a, blank)).toEqual([]);
});
test("round-trip draft, preserve skipped topics and require feedback for text", () => {
  const items = sample(a, data);
  items[0].scratch = "draft";
  items[0].response = "hello";
  const state = diagnosticSchema.parse(
    JSON.parse(
      JSON.stringify({
        ...stateFor(a),
        draft: { started: 10, submitted: 3010, items },
      }),
    ),
  );
  expect(state.draft!.items[0].scratch).toBe("draft");
  expect(finish(state)).toBe(state);
  state.draft!.items[0].self = false;
  const saved = finish(state);
  expect(saved.history[0].seconds).toBe(3);
  expect(saved.draft).toBeUndefined();
  const first = { ...a, diagnostic: saved },
    second = { ...b, diagnostic: saved };
  expect(diagnosticSummary(first, data)).toEqual({
    attempted: 1,
    correct: 0,
    weak: ["SQL"],
    attempts: 1,
    nextLesson: "note2026",
  });
  expect(diagnosticSummary(second, data).attempts).toBe(0);
  expect(
    diagnosticSummary(first, { ...data, notes: data.notes.slice(1) })
      .nextLesson,
  ).toBeUndefined();
});
test("choice grade ignores self report and preserves history", () => {
  const items = sample(a, data);
  items[1].response = "A";
  items[1].self = true;
  expect(outcome(items[1])).toBe(false);
  const state = finish({
    ...stateFor(a),
    draft: { items, started: 1, submitted: 2 },
  });
  const corrected = items.map((q) =>
    q.correct < 0 ? q : { ...q, response: "B" },
  );
  const next = finish({
    ...state,
    draft: { items: corrected, started: 4, submitted: 5 },
  });
  expect(next.history.map((r) => stats(r.items).correct)).toEqual([0, 1]);
});
test("limit and rotate groups; priority can override", () => {
  const source = {
    ...data,
    questions: Array.from({ length: 20 }, (_, i) => ({
      ...data.questions[0],
      id: "q" + i,
      topic: "topic" + i,
    })),
  };
  const items = sample(a, source);
  expect(new Set(items.map((q) => q.skill)).size).toBe(12);
  const diagnostic = {
    ...stateFor(a),
    history: [{ items, at: 5, seconds: 2 }],
  };
  expect(sample({ ...a, diagnostic }, source)[0].skill).toBe("topic0");
  expect(
    sample(
      { ...a, diagnostic: { ...diagnostic, priority: "topic19" } },
      source,
    )[0].skill,
  ).toBe("topic19");
});
