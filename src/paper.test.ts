import { it, expect } from "vitest";
import {
  begin,
  submit,
  score,
  weaknesses,
  pause,
  resume,
  elapsedMs,
  studioSchema,
  type Paper,
} from "./paper";
import { blank, parseLibrary } from "./study";
const item = {
  source: "d",
  position: 0,
  code: "1",
  prompt: "2+3",
  topic: "Cộng",
  format: "Bài tính",
  answer: "5",
  status: "Đã kiểm chứng",
  evidence: "2+3 = 5",
  options: [],
  origin: "Gốc",
  solution: "",
  hint1: "",
  hint2: "",
  criteria: ["Tổng"],
  weight: 1,
  minutes: 1,
  starter: "",
};
const p: Paper = {
  id: "p",
  title: "p",
  minutes: 2,
  items: [
    item,
    {
      ...item,
      code: "2",
      answer: "Đúng",
      options: ["Sai", "Đúng"],
      status: "Chính thức",
      weight: 3,
    },
  ],
};
it("preserves mixed drafts, weighted grades and clears errors only after successful retry", () => {
  const a = begin(p, false, 10);
  a.answers[0].text = "4";
  a.answers[1].text = "B";
  const paused = pause(a, p, 30);
  expect(elapsedMs(paused, p, 42)).toBe(20);
  const r = submit(resume(paused, p, 60), p, 80);
  expect(r.elapsed).toBe(40);
  expect(score(r, p)).toBe(7.5);
  expect(weaknesses({ papers: [p], runs: [r] })).toEqual([item]);
  const b = begin(p, true, 100);
  b.answers[0].text = "5";
  b.answers[1].text = "Đúng";
  expect(pause(b, p, 105)).toEqual(b);
  const s = studioSchema.parse({ papers: [p], runs: [r, submit(b, p, 110)] });
  expect(weaknesses(s)).toEqual([]);
  expect(s.runs[0].answers[0].text).toBe("4");
});
it("never confirms guesses, contradictory or missing answers", () => {
  for (const status of ["Mâu thuẫn", "Chưa có", "AI chưa kiểm chứng"]) {
    const paper = { ...p, items: [{ ...item, status }] };
    const r = begin(paper, true, 1);
    r.answers[0].text = "1";
    expect(score(submit(r, paper, 2), paper)).toBeNull();
  }
});
it("rejects papers from another course and malformed run references", () => {
  expect(() =>
    studioSchema.parse({ papers: [], runs: [begin(p, true)] }),
  ).toThrow();
  expect(() =>
    parseLibrary({
      ...blank,
      courses: [
        {
          id: "it",
          code: "it",
          name: "it",
          term: "HK1",
          archived: false,
          chapters: [{ id: "c", name: "C" }],
          studio: { papers: [p], runs: [] },
        },
      ],
    }),
  ).toThrow();
});

it("does not round a nearby decimal to a match", () => {
  const r = begin(p, false);
  r.answers[0].text = "5.00000000000000001";
  expect(submit(r, p, Date.now()).answers[0].points).toBe(0);
});
