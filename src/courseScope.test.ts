import { expect, test } from "vitest";
import { blank, parseLibrary, type Library } from "./study";
import { advance, startRun } from "./mock";
import {
  courseSearch,
  courseProgress,
  mergeScopedLibrary,
  scopedLibrary,
} from "./courseScope";

function sample() {
  const d: Library = structuredClone(blank);
  for (const id of ["a", "b"]) {
    const term = id === "a" ? "HK1" : "HK2";
    const chapter = "chapter" + id;
    const lesson = "lesson" + id;
    const source = "doc" + id;
    d.courses.push({
      id,
      code: "IT004",
      name: "CSDL",
      term,
      archived: false,
      chapters: [{ id: chapter, name: "SQL" }],
      lastLesson: lesson,
    });
    d.notes.push({
      id: lesson,
      chapter,
      title: term,
      body: "SELECT " + term,
      position: 0,
      cards: [],
    });
    d.docs.push({
      id: source,
      title: "Đề " + term,
      course: id,
      source: term,
      lesson,
      name: "",
      url: "https://example.org/" + id,
      hash: "",
      size: 0,
      type: "Liên kết",
      rights: "Cá nhân",
      page: 1,
      start: 0,
      end: 0,
      resume: 0,
      memo: "",
    });
    d.questions.push({
      id: "question" + id,
      code: "SQL-01",
      course: id,
      chapters: [chapter],
      prompt: "Câu 1",
      answer: "A",
      choices: ["A", "B"],
      correct: 0,
      solution: "",
      label: "Chính thức",
      source,
      page: 5,
      topic: "Lọc nhóm",
    });
    const q = d.questions.at(-1)!;
    d.exams.push({
      id: "exam" + id,
      course: id,
      title: "SQL",
      category: "Quiz",
      group: "QA",
      term,
      source,
      questions: [q.id],
      frozen: [q],
    });
    const exam = d.exams.at(-1)!;
    const run = advance(
      advance(
        startRun(exam, 1, 100),
        { kind: "answer", value: id === "a" ? 0 : 1 },
        200,
      ),
      { kind: "submit" },
      300,
    );
    d.runs.push(run);
    d.tasks.push({
      id: "task" + id,
      title: term,
      due: 0,
      done: false,
      course: id,
    });
    if (id === "b")
      d.tasks.push({
        id: "review",
        title: term,
        due: 0,
        done: false,
        review: { run: run.id, exam: exam.id, question: q.id, attempts: [] },
      });
  }
  d.tasks.push({ id: "global", title: "Global", due: 0, done: false });
  d.current = "lessonb";
  d.readLessons = ["lessona"];
  return parseLibrary(d);
}

test("same course code and question number keep sources and results separate by enrollment", () => {
  const d = sample(),
    [a, b] = d.courses;
  for (const course of [a, b]) {
    const hits = courseSearch(d, course, "SQL-01 loc nhom trac nghiem");
    expect(hits).toHaveLength(1);
    expect(hits[0]).toMatchObject({
      id: "question" + course.id,
      term: course.term,
      number: 1,
      source: "Đề " + course.term + " · " + course.term + " · trang 5",
    });
  }
  expect(courseSearch(d, a, "HK2")).toEqual([]);
  expect(courseProgress(d, a)).toMatchObject({
    done: 1,
    total: 1,
    latestScore: 10,
    correct: 1,
    attempted: 1,
  });
  expect(courseProgress(d, b)).toMatchObject({
    done: 0,
    total: 1,
    latestScore: 0,
    correct: 0,
    attempted: 1,
  });
  expect(scopedLibrary(d, a).tasks.map((t) => t.id)).toEqual(["taska"]);
  expect(scopedLibrary(d, b).tasks.map((t) => t.id)).toEqual([
    "taskb",
    "review",
  ]);
  expect(scopedLibrary(d, a).current).toBe("lessona");
});

test("merge updates only active scope and preserves outside rows, current and global tasks", () => {
  const d = sample(),
    [a, b] = d.courses;
  const scope = scopedLibrary(d, a);
  const next = mergeScopedLibrary(d, a, {
    ...scope,
    notes: scope.notes.map((n) => ({ ...n, title: "Updated" })),
    tasks: [],
    readLessons: [],
  });
  expect(scopedLibrary(next, b)).toEqual(scopedLibrary(d, b));
  expect(next.current).toBe(d.current);
  expect(next.tasks.map((t) => t.id)).toEqual(["taskb", "review", "global"]);
  expect(next.notes[0].title).toBe("Updated");
  expect(d.notes[0].title).toBe("HK1");
});

test("merge rejects crossing the boundary via references, task ownership, or ID collisions", () => {
  const d = sample(),
    [a, b] = d.courses;
  const scope = scopedLibrary(d, a);
  for (const changed of [
    { courses: [b] },
    { tasks: [d.tasks[1]] },
    { current: "lessonb" },
    { notes: [...scope.notes, { ...scope.notes[0], id: "lessonb" }] },
    { docs: [{ ...scope.docs[0], lesson: "lessonb" }] },
  ]) {
    expect(() => mergeScopedLibrary(d, a, { ...scope, ...changed })).toThrow();
  }
});
