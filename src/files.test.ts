import "fake-indexeddb/auto";
import { test, expect } from "vitest";
import { localProvider, pack, unpack, prepare } from "./files";
import { blank, parseLibrary } from "./study";
import { withSamples } from "./samples";
import { estimate, threshold, type Resource } from "./resources";
import { createRepository } from "./storage";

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
