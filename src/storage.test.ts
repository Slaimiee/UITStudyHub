import "fake-indexeddb/auto";
import { openDB } from "idb";
import { withSamples } from "./samples";
import { grade, mistakes } from "./study";
import { expect, test } from "vitest";
import { createRepository } from "./storage";
import { parseLibrary as validate, blank as empty, maxBytes } from "./study";

const note = {
  id: "1",
  course: "IT004",
  title: "Truy vấn",
  body: "WHERE và HAVING",
};
const old = { version: 1, notes: [note] };
const current = validate(old);
test("đọc trực tiếp kho Phase 2 rồi lưu tiếp với cùng phiên ghi", async () => {
  const db = await openDB("phase-two", 1, {
    upgrade(db) {
      db.createObjectStore("workspace");
    },
  });
  await db.put(
    "workspace",
    { revision: 8, data: { ...old, version: 2, current: "1" } },
    "local",
  );
  db.close();
  const repo = createRepository("phase-two");
  const state = await repo.load();
  expect(state).toEqual({ revision: 8, data: current });
  const saved = await repo.save(state.data, state.revision);
  expect(saved.revision).toEqual(9);
  expect(await repo.load()).toEqual(saved);
});
test("giữ sáu bài, mười câu, vị trí đọc và sổ sai khi phục hồi", async () => {
  const data = withSamples(empty);
  expect(data.courses).toHaveLength(2);
  expect(data.notes).toHaveLength(6);
  for (const c of data.courses) {
    const notes = data.notes.filter((n) => n.chapter === c.chapters[0].id);
    expect(notes).toHaveLength(3);
    expect(notes.flatMap((n) => n.cards)).toHaveLength(5);
  }
  const first = data.notes[0];
  first.position = 780;
  const graded = grade(data, first.id, first.cards[0].id, false);
  const repo = createRepository("samples");
  await repo.save(validate(JSON.parse(JSON.stringify(graded))), 0);
  const restored = (await repo.load()).data;
  expect(restored).toEqual(graded);
  expect(mistakes(restored)).toHaveLength(1);
});
test("nâng cấp định dạng cũ mà không sửa bản gốc", () => {
  expect(current).toMatchObject({
    version: 3,
    current: "1",
    notes: [{ body: note.body }],
  });
  expect(old.version).toBe(1);
  expect(validate({ version: 1, notes: [] })).toEqual(empty);
});
test("lưu, mở lại và khôi phục trên kho khác", async () => {
  const store = createRepository("a");
  expect((await store.load()).data).toEqual(empty);
  await store.save(current, 0);
  const saved = await createRepository("a").load();
  const copy = createRepository("copy");
  await copy.save(validate(JSON.parse(JSON.stringify(saved.data))), 0);
  expect(await copy.load()).toEqual(saved);
});
test("không ghi đè thay đổi từ tab khác", async () => {
  const repo = createRepository("race");
  await repo.save(current, 0);
  await expect(repo.save(empty, 0)).rejects.toThrow("tab khác");
  expect((await repo.load()).data).toEqual(current);
});
test("từ chối dữ liệu hỏng trước khi thay bản đang dùng", async () => {
  const repo = createRepository("broken");
  await repo.save(current, 0);
  for (const bad of [
    null,
    {},
    { ...old, version: 4 },
    { ...old, notes: [note, note] },
    { ...current, current: "missing" },
    { ...old, notes: [{ ...note, body: 1 }] },
  ]) {
    expect(() => validate(bad)).toThrow();
  }
  await expect(
    repo.save(
      {
        ...current,
        notes: [{ ...current.notes[0], body: "a".repeat(maxBytes) }],
      },
      1,
    ),
  ).rejects.toThrow("5 MB");
  expect((await repo.load()).data).toEqual(current);
});
