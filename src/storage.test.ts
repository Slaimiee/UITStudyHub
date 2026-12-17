import "fake-indexeddb/auto";
import { expect, test } from "vitest";
import { createRepository, validate, empty, maxBytes } from "./storage";

const note = {
  id: "1",
  course: "IT004",
  title: "Truy vấn",
  body: "WHERE và HAVING",
};
const old = { version: 1, notes: [note] };
const current = validate(old);
test("nâng cấp định dạng cũ mà không sửa bản gốc", () => {
  expect(current).toEqual({ ...old, version: 2, current: "1" });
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
    { ...old, version: 3 },
    { ...old, notes: [note, note] },
    { ...current, current: "missing" },
    { ...old, notes: [{ ...note, body: 1 }] },
  ]) {
    expect(() => validate(bad)).toThrow();
  }
  await expect(
    repo.save(
      { ...current, notes: [{ ...note, body: "a".repeat(maxBytes) }] },
      1,
    ),
  ).rejects.toThrow("5 MB");
  expect((await repo.load()).data).toEqual(current);
});
