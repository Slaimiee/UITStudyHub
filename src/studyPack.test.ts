import { expect, it } from "vitest";
import { compareTsv, packSchema } from "./studyPack";
const question = {
  id: "test",
  group: "test",
  prompt: "test",
  answer: "test",
  ordered: true,
  expected: "Id\tValue\n1\tNULL\n1\tNULL\n2\t8",
};
it("checks multiplicity, column names, NULL and ordering", () => {
  expect(compareTsv(question, question.expected).ok).toBe(true);
  for (const bad of [
    "Value\tId\nNULL\t1\nNULL\t1\n8\t2",
    "Id\tValue\n1\tNULL\n2\t8",
    "Id\tValue\n1\t\n1\t\n2\t8",
    "Id\tValue\n2\t8\n1\tNULL\n1\tNULL",
  ])
    expect(compareTsv(question, bad).ok).toBe(false);
  expect(
    compareTsv(
      { ...question, ordered: false },
      "Id\tValue\n2\t8\n1\tNULL\n1\tNULL",
    ).ok,
  ).toBe(true);
  expect(compareTsv({ ...question, expected: "A" }, "A\r\n").ok).toBe(true);
  expect(packSchema.safeParse({ code: "IT004", version: 1 }).success).toBe(
    false,
  );
});
