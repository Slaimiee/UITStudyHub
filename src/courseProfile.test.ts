import { test, expect } from "vitest";
import {
  additionalChapters,
  estimate,
  profileSchema,
  sameOffering,
} from "./courseProfile";

test("template changes only propose missing chapters", () => {
  const original = [{ name: "truy vấn sql" }];
  expect(additionalChapters("database", original)).toEqual([
    "Mô hình dữ liệu",
    "Đại số quan hệ",
    "Chuẩn hóa",
  ]);
  expect(original).toEqual([{ name: "truy vấn sql" }]);
});
test("offering keys distinguish section, year and semester", () => {
  const a = {
    code: "IT004",
    term: "HK1",
    profile: profileSchema.parse({ className: "A", year: "2026" }),
  };
  expect(sameOffering(a, { ...a, code: " it004 " })).toBe(true);
  expect(sameOffering(a, { ...a, term: "HK2" })).toBe(false);
  for (const change of [{ year: "2027" }, { className: "B" }])
    expect(
      sameOffering(a, { ...a, profile: { ...a.profile, ...change } }),
    ).toBe(false);
});
test("zero is a valid grade, missing scores or incomplete weights are not estimates", () => {
  const a = { name: "A", weight: "33.33", score: "0" },
    b = { name: "B", weight: "66.67", score: "9" };
  expect(estimate([a, b]).score).toBeCloseTo(6.0003);
  expect(estimate([a]).score).toBeNull();
  expect(estimate([a, { ...b, score: "" }]).score).toBeNull();
  expect(
    profileSchema.safeParse({ grades: [{ ...a, score: "11" }] }).success,
  ).toBe(false);
});
test("independent exam rules, safe NotebookLM links and tool flags", () => {
  const a = profileSchema.parse({ tools: [] });
  a.exams[0].scope = "SELECT";
  expect(a.exams[1].scope).toBe("");
  expect(profileSchema.parse({}).exams[0].scope).toBe("");
  expect(
    profileSchema.safeParse({
      ...a,
      exams: [a.exams[0], a.exams[0], a.exams[1]],
    }).success,
  ).toBe(false);
  expect(
    profileSchema.safeParse({
      notebookUrl: "https://notebooklm.google.com.evil.invalid/",
    }).success,
  ).toBe(false);
  expect(
    profileSchema.parse({
      ...a,
      notebookUrl: "https://notebooklm.google.com/notebook/test",
    }).tools,
  ).toEqual([]);
});
