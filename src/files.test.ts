import { advance, startRun, score } from "./mock";
import "fake-indexeddb/auto";
import { test, expect } from "vitest";
import { localProvider, pack, unpack, prepare } from "./files";
import { blank, parseLibrary } from "./study";
import { withSamples } from "./samples";
import { estimate, threshold, type Resource } from "./resources";
import { createRepository } from "./storage";
import {
  bucketLimit,
  fileLimit,
  usesDocument,
  type Question,
} from "./resources";
import { connect } from "./files";

test("kho v3 giữ nguyên bài và nâng lên v5 với thư viện trống", () => {
  const { exams, docs, questions, ...old } = withSamples(blank);
  const migrated = parseLibrary({ ...old, version: 3 });
  expect(migrated).toEqual({ ...old, version: 5, exams, docs, questions });
});
test("đề chốt giữ phiên bản câu, từ chối tham chiếu chéo môn và tên tệp lạ", () => {
  const data = withSamples(blank);
  const course = data.courses[0].id;
  const doc: Resource = {
    id: "d",
    title: "Đề mẫu",
    source: "Tự soạn",
    course,
    lesson: "",
    name: "",
    url: "https://example.org/",
    hash: "",
    size: 0,
    type: "Liên kết",
    rights: "Cá nhân",
    page: 1,
    start: 0,
    end: 0,
    resume: 0,
    memo: "",
  };
  const q: Question = {
    id: "q",
    course,
    chapters: [],
    prompt: "Câu gốc",
    answer: "A",
    solution: "Giải thích",
    label: "Chính thức",
    source: "d",
    page: 1,
    topic: "SQL",
  };
  data.docs = [doc];
  data.questions = [{ ...q, prompt: "Mới", source: "", label: "Tham khảo" }];
  data.exams = [
    {
      id: "e",
      course,
      title: "Đề",
      term: "HK1",
      category: "Quiz",
      group: "Lớp",
      source: "",
      questions: ["q"],
      frozen: [q],
    },
  ];
  expect(usesDocument(data, "d")).toBe(true);
  expect(parseLibrary(data).exams[0].frozen[0].prompt).toBe("Câu gốc");
  expect(() =>
    parseLibrary({ ...data, docs: [{ ...doc, course: data.courses[1].id }] }),
  ).toThrow();
  expect(() =>
    parseLibrary({
      ...data,
      docs: [
        {
          ...doc,
          type: "PDF",
          hash: "a".repeat(64),
          size: 5,
          name: "bad.exe",
          url: "",
        },
      ],
    }),
  ).toThrow();
});
test("đọc kho v4, khôi phục bài thi từ khóa đã chốt và từ chối lịch sử sai", async () => {
  const d = withSamples(blank);
  const { tasks, runs, readLessons, ...old } = d;
  expect(parseLibrary({ ...old, version: 4 })).toEqual(d);
  const course = d.courses[0].id;
  d.docs = [
    {
      id: "source",
      title: "SQL",
      source: "QA",
      course,
      lesson: "",
      name: "",
      url: "https://example.org/",
      hash: "",
      size: 0,
      type: "Liên kết",
      rights: "Cá nhân",
      page: 1,
      start: 0,
      end: 0,
      resume: 0,
      memo: "",
    },
  ];
  const key: Question = {
    id: "q",
    course,
    chapters: [],
    prompt: "Lọc nhóm?",
    answer: "HAVING",
    choices: ["HAVING", "WHERE"],
    correct: 0,
    solution: "",
    label: "Chính thức",
    source: "source",
    page: 1,
    topic: "SQL",
  };
  d.questions = [{ ...key, correct: 1, answer: "WHERE" }];
  d.exams = [
    {
      id: "exam",
      course,
      title: "SQL",
      category: "Quiz",
      group: "QA",
      term: "HK1",
      source: "source",
      questions: ["q"],
      frozen: [key],
    },
  ];
  const r = advance(
    advance(startRun(d.exams[0], 1, 100), { kind: "answer", value: 0 }, 200),
    { kind: "submit" },
    300,
  );
  d.runs = [r];
  d.tasks = [{ id: "t", title: "SQL", due: 100, done: false }];
  d.readLessons = [d.notes[0].id];
  const { data } = await unpack(await pack(d));
  expect(data).toEqual(d);
  expect(score(data.runs[0], data.exams[0])).toBe(1);
  for (const bad of [
    { runs: [{ ...r, exam: "other" }] },
    { runs: [{ ...r, answers: [2] }] },
    { runs: [r, r] },
    { readLessons: ["absent"] },
    {
      tasks: [
        {
          ...d.tasks[0],
          review: { exam: r.exam, question: "q", run: r.id, attempts: [] },
        },
      ],
    },
  ])
    expect(() => parseLibrary({ ...d, ...bad })).toThrow();
});
test("hạn mức bao gồm tệp mồ côi và từ chối nguyên giao dịch", async () => {
  const name = "full";
  const db = await connect(name);
  await db.put("sizes", { size: bucketLimit, hash: "old", type: "PDF" }, "old");
  db.close();
  const upload = await prepare(new Blob(["%PDF-more"]), "a.pdf");
  const data = withSamples(blank);
  data.docs = [
    {
      id: "new",
      course: data.courses[0].id,
      lesson: "",
      name: "a.pdf",
      type: "PDF",
      size: upload.size,
      hash: upload.hash,
      url: "",
      start: 0,
      end: 0,
      page: 1,
      resume: 0,
      memo: "",
      source: "UIT",
      rights: "Cá nhân",
      title: "A",
    },
  ];
  await expect(createRepository(name).save(data, 0, [upload])).rejects.toThrow(
    "256 MiB",
  );
  expect((await createRepository(name).load()).revision).toBe(0);
  expect(await localProvider(name).list()).toHaveLength(1);
  await expect(
    prepare({ size: fileLimit + 1 } as Blob, "big.pdf"),
  ).rejects.toThrow("64 MiB");
});

test("two courses, one object, independent users, recover and remove safely", async () => {
  const data = withSamples(blank);
  const file = await prepare(new Blob(["%PDF-test"]), "sample.pdf");
  const doc: Resource = {
    title: "Mẫu",
    name: "sample.pdf",
    id: "A",
    source: "UIT",
    rights: "Cá nhân",
    course: data.courses[0].id,
    lesson: data.notes[0].id,
    type: "PDF",
    page: 1,
    start: 0,
    end: 0,
    resume: 0,
    url: "",
    memo: "",
    hash: file.hash,
    size: file.size,
  };
  data.docs = [
    doc,
    { ...doc, id: "B", course: data.courses[1].id, lesson: "" },
  ];
  const a = localProvider("userA"),
    b = localProvider("userB");
  const repo = createRepository("userA");
  await repo.save(data, 0, [file]);
  expect(await a.list()).toHaveLength(1);
  expect(await b.list()).toHaveLength(0);
  await expect(b.read(file.hash)).rejects.toThrow();
  await expect(a.remove(file.hash)).rejects.toThrow();
  expect(await (await a.read(file.hash, 0, 4)).text()).toBe("%PDF");
  const bundle = await pack(data, a);
  const copy = await unpack(bundle);
  expect(copy.files).toHaveLength(1);
  expect(copy.data).toEqual(data);
  await b.write(copy.data, 0, copy.files);
  expect(await (await b.read(file.hash)).text()).toBe("%PDF-test");
  await expect(unpack(new Blob([bundle.slice(0, -1), "X"]))).rejects.toThrow();
  await repo.save(blank, 1);
  await a.remove(file.hash);
  expect(await a.list()).toHaveLength(0);
  expect(await b.list()).toHaveLength(1);
  expect(() =>
    parseLibrary({ ...data, docs: [{ ...doc, course: "other" }] }),
  ).toThrow();
});
test("reject unknown files and missing objects without replacing active data", async () => {
  await expect(prepare(new Blob(["bad"]), "fake.pdf")).rejects.toThrow();
  await expect(prepare(new Blob(["a"]), "app.exe")).rejects.toThrow();
  const repo = createRepository("quota");
  const data = withSamples(blank);
  await repo.save(data, 0);
  const r: Resource = {
    id: "a",
    title: "X",
    course: data.courses[0].id,
    type: "PDF",
    hash: "0".repeat(64),
    size: 8,
    url: "",
    source: "A",
    rights: "Cá nhân",
    name: "a.pdf",
    lesson: "",
    start: 0,
    end: 0,
    resume: 0,
    memo: "",
    page: 1,
  };
  await expect(repo.save({ ...data, docs: [r] }, 1)).rejects.toThrow();
  expect((await repo.load()).data).toEqual(data);
  expect(() =>
    parseLibrary({
      ...data,
      docs: [
        {
          ...r,
          type: "Liên kết",
          hash: "",
          size: 0,
          url: "javascript:void(0)",
        },
      ],
    }),
  ).toThrow();
});
test("GB-month, request rounding and alerts", () => {
  for (const [i, n] of [1, 10, 50, 100, 500, 1000].entries()) {
    expect(estimate(n, 0, 0)).toBeCloseTo(
      [0, 0, 0.74, 1.665, 9.065, 18.315][i],
      5,
    );
    expect(estimate(n * 2, 0, 0)).toBeCloseTo(
      [0, 0.185, 1.665, 3.515, 18.315, 36.815][i],
      5,
    );
    expect(estimate(n, 0, 0, 0.015)).toBeCloseTo(
      [0, 0, 0.6, 1.35, 7.35, 14.85][i],
      5,
    );
  }
  expect(estimate(0, 1000001, 10000001)).toBeCloseTo(4.86);
  expect([49, 50, 75, 90, 100, 105].map(threshold)).toEqual([
    0, 50, 75, 90, 100, 100,
  ]);
});
