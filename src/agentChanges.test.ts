import { describe, it, expect } from "vitest";
import { actionsSchema, planChanges } from "./agentChanges";
import { blank, type Library } from "./study";
const fixture = (): Library => ({
  ...structuredClone(blank),
  courses: ["a", "b"].map((id) => ({
    id,
    name: id,
    code: id,
    term: "HK1",
    archived: false,
    chapters: [1, 2].map((i) => ({ id: id + i, name: "Chương " + i })),
  })),
  notes: ["a1", "a2", "b1"].map((chapter) => ({
    id: "n" + chapter,
    chapter,
    title: "Bài một",
    body: "ghi chú",
    position: 0,
    cards: [],
  })),
});
const file = {
  op: "file",
  ref: "$file",
  name: "sample.txt",
  lesson: "na1",
  base64: btoa("study"),
};
const lesson = {
  op: "lesson",
  chapter: "a1",
  title: "Bài hai",
  body: "Lý thuyết",
  ref: "$new",
  source: "$file",
  page: 2,
};
const question = {
  op: "question",
  chapter: "a1",
  source: "$file",
  prompt: "1+1?",
  answer: "2",
  choices: ["2", "1"],
  correct: 0,
  ref: "$q",
};
const exam = {
  op: "exam",
  source: "$file",
  questions: ["$q"],
  title: "Ôn tập",
};
describe("agent scoped planning", () => {
  it("plans a complete lesson without mutating the original", async () => {
    const input = fixture();
    expect(actionsSchema.type).toBe("array");
    const batch = await planChanges(
      input,
      "a",
      ["a1"],
      [
        file,
        lesson,
        {
          op: "card",
          lesson: "$new",
          source: "$file",
          prompt: "A?",
          answer: "A",
        },
        {
          op: "path",
          chapter: "a1",
          title: "Lộ trình",
          steps: ["na1", "$new"],
        },
        question,
        exam,
      ],
    );
    expect(input).toEqual(fixture());
    expect(batch.permissions).toEqual(["materials", "lessons", "questions"]);
    expect(batch.sensitive).toBe(false);
    expect(batch.summary).toHaveLength(6);
    expect(await batch.files[0].blob.text()).toBe("study");
    expect(batch.data.notes[3].body).toContain("sample.txt · tr. 2");
    expect(batch.data.notes[3].cards[0].answer).toContain("sample.txt");
    expect(batch.data.notes[4].body).toContain("2. Chương 1 · Bài hai");
    expect(batch.data.exams[0].questions).toEqual([batch.data.questions[0].id]);
    expect(batch.data.questions[0]).toMatchObject({
      label: "Tham khảo",
      source: batch.data.docs[0].id,
    });
  });
  it("rejects duplicate imports, wrong answers and untrusted fields", async () => {
    for (const changes of [
      [file, file],
      [file, { ...question, correct: 1 }],
      [{ ...file, name: "../import.txt" }],
      [{ ...file, path: "local" }],
      [file, { ...question, label: "Chính thức" }],
      [{ op: "link", url: "javascript:void(0)", title: "Example" }],
      [file, { ...lesson, ref: "$file" }],
    ]) {
      await expect(planChanges(fixture(), "a", [], changes)).rejects.toThrow();
    }
  });
  it("rejects cross-course access and stale grants", async () => {
    const input = fixture();
    for (const action of [
      { op: "delete", kind: "lesson", id: "nb1" },
      {
        op: "edit",
        kind: "lesson",
        id: "na2",
        field: "title",
        value: "Nội dung",
      },
      { ...file, lesson: "nb1" },
      { ...file, lesson: undefined },
      { op: "chapter", name: "Chương khác" },
      { op: "path", title: "Lộ trình", chapter: "a1", steps: ["na2"] },
    ]) {
      await expect(planChanges(input, "a", ["a1"], [action])).rejects.toThrow();
    }
    await expect(planChanges(input, "a", ["b1"], [file])).rejects.toThrow();
    expect(input).toEqual(fixture());
  });
  it("prevents broken references and flags sensitive edits", async () => {
    const { data } = await planChanges(
      fixture(),
      "a",
      [],
      [file, question, exam],
    );
    await expect(
      planChanges(
        data,
        "a",
        [],
        [{ op: "delete", kind: "question", id: data.questions[0].id }],
      ),
    ).rejects.toThrow();
    const plan = await planChanges(
      data,
      "a",
      [],
      [
        {
          op: "edit",
          kind: "lesson",
          id: "na1",
          field: "title",
          value: "Bài mới",
        },
        { op: "delete", kind: "exam", id: data.exams[0].id },
      ],
    );
    expect(plan.sensitive).toBe(true);
    expect(plan.permissions).toContain("delete");
    expect(plan.data.exams).toHaveLength(0);
    expect(plan.data.notes[0].title).toBe("Bài mới");
    expect(data.notes[0].title).toBe("Bài một");
  });
});

it("attaches a new MCP source to its sole lesson and preserves explicit and shared scope", async () => {
  const unbound = { ...file, lesson: undefined };
  const plan = (...actions: unknown[]) =>
    planChanges(fixture(), "a", [], actions);
  const one = await plan(unbound, lesson);
  expect(one.data.docs[0].lesson).toBe(
    one.data.notes.find((n) => n.title === lesson.title)?.id,
  );
  const shared = await plan(unbound, lesson, {
    ...lesson,
    ref: "$second",
    title: "Second",
  });
  expect(shared.data.docs[0].lesson).toBe("");
  const explicit = await plan(file, lesson);
  expect(explicit.data.docs[0].lesson).toBe(file.lesson);
});
