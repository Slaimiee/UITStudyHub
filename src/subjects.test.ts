import { it, expect } from "vitest";
import { blank, parseLibrary, type Course } from "./study";
import { profileSchema } from "./courseProfile";
import { ids, subject, taskKind } from "./subjects";
import { cppTasks } from "./cppTasks";
import { simTasks } from "./simTasks";
import { extraTasks } from "./extraTasks";
import { recordFor, withRecord, evaluateLab } from "./labTasks";
it.each(ids)("resolves %s", (template) => {
  const profile = profileSchema.parse({ template });
  const kind = taskKind(subject({ code: "X", profile } as Course));
  if (kind !== "database")
    expect(
      [...cppTasks(kind), ...simTasks(kind), ...extraTasks(kind)].length,
    ).toBeGreaterThan(0);
});
it("keeps submissions isolated across tool changes and sections", () => {
  const course = (id: string): Course => ({
    id,
    code: "IT001",
    term: "HK1",
    name: "Test",
    archived: false,
    chapters: [{ id: "chapter-" + id, name: "Test" }],
    profile: profileSchema.parse({ template: "it001", className: id }),
  });
  const a = course("a"),
    b = course("b"),
    q = cppTasks("it001")[0];
  const r = {
    ...recordFor(a, subject(a), q),
    draft: "draft",
    result: q.expected,
  };
  const saved = withRecord(a, evaluateLab(r, q));
  saved.profile!.lab = "it007";
  const [first, second] = parseLibrary({
    ...blank,
    courses: [saved, b],
  }).courses;
  expect(subject(first)).toBe("it007");
  expect(recordFor(second, "it001", q).history).toHaveLength(0);
  delete first.profile!.lab;
  expect(recordFor(first, subject(first), q).history[0]).toMatchObject({
    passed: true,
    draft: "draft",
  });
});
