import { expect, test } from "vitest";
import {
  startRun,
  advance,
  expire,
  runSchema,
  validRun,
  score,
  remainingMs,
  gradable,
  validChoices,
} from "./mock";
const key = {
  choices: ["Đúng", "Sai"],
  correct: 0,
  label: "Chính thức",
  source: "source",
  answer: "Đúng",
};
const paper = {
  id: "exam",
  frozen: [key, { ...key, answer: "Sai", correct: 1 }],
};
test("chỉ chấm đề trắc nghiệm đã chốt và có khóa chính thức khớp nguồn", () => {
  expect(gradable(key)).toBe(true);
  expect(validChoices({ ...key, choices: undefined, correct: undefined })).toBe(
    true,
  );
  for (const q of [
    { ...key, source: "" },
    { ...key, label: "Tham khảo" },
    { ...key, choices: ["Đúng", "đúng "] },
    { ...key, correct: 1 },
    { ...key, correct: 2 },
    { ...key, choices: ["Đúng", " "] },
  ]) {
    expect(gradable(q)).toBe(false);
    expect(() => startRun({ ...paper, frozen: [q] }, 1)).toThrow();
  }
  expect(() => startRun({ ...paper, frozen: [] }, 1)).toThrow();
});
test("tạm dừng và nạp lại bài không làm mất lựa chọn hoặc trừ giờ nghỉ", () => {
  const run = startRun(paper, 1, 1000);
  const chosen = advance(run, { kind: "answer", value: 0 }, 3000);
  const paused = advance(chosen, { kind: "pause" }, 11000);
  expect(remainingMs(paused, 999999)).toBe(50000);
  expect(advance(paused, { kind: "submit" }, 999999)).toBe(paused);
  const restored = runSchema.parse(JSON.parse(JSON.stringify(paused)));
  const resumed = advance(restored, { kind: "resume" }, 100000);
  expect(resumed.deadline).toBe(150000);
  expect(resumed.answers).toEqual([0, -1]);
  expect(remainingMs(resumed, 102000)).toBe(48000);
});
test("hết giờ ở tab nền tự nộp đúng mốc và không nhận đáp án trễ", () => {
  const run = startRun(paper, 1, 1000);
  const expired = expire(run, 61001);
  expect(expired.submittedAt).toBe(61000);
  expect(advance(run, { kind: "answer", value: 0 }, 61000)).toEqual(expired);
  expect(expire(expired, 90000)).toBe(expired);
  expect(score(expired, paper)).toBe(0);
  expect(runSchema.parse(expired)).toEqual(expired);
});
test("nộp sớm chấm theo khóa, giữ câu sai và khóa thay đổi", () => {
  let run = startRun(paper, 2, 500);
  run = advance(run, { kind: "answer", value: 0 }, 2000);
  run = advance(run, { kind: "navigate", index: 1 }, 3000);
  run = advance(run, { kind: "answer", value: 0 }, 4000);
  run = advance(run, { kind: "submit" }, 6000);
  expect(run.remaining).toBe(114500);
  expect(score(run, paper)).toBe(1);
  expect(advance(run, { kind: "answer", value: 1 }, 8000)).toBe(run);
  expect(validRun(run, paper)).toBe(true);
  expect(validRun({ ...run, answers: [2, 1] }, paper)).toBe(false);
  expect(validRun({ ...run, exam: "wrong" }, paper)).toBe(false);
  expect(runSchema.safeParse({ ...run, paused: true }).success).toBe(false);
  expect(runSchema.safeParse({ ...run, index: 2 }).success).toBe(false);
});
