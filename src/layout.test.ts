import { test, expect } from "vitest";
import {
  chosen,
  original,
  readBook,
  prefKey,
  move,
  sorted,
  storeBook,
} from "./layout";
test("isolates accounts, vaults and courses, restores named variants", () => {
  const key = prefKey("vault-A", "IT004");
  const data = new Map<string, string>();
  const style = {
    ...original,
    order: ["stats", "lead"],
    accent: "jade" as const,
    hidden: ["docs"],
  };
  storeBook({ setItem: (k, v) => data.set(k, v) }, key, {
    current: "Ôn thi",
    layouts: [
      { name: "Đọc", design: original },
      { name: "Ôn thi", design: style },
    ],
  });
  expect(chosen(readBook(data.get(key)!))).toEqual(style);
  for (const other of [
    prefKey("vault-B", "IT004"),
    prefKey("vault-A"),
    prefKey("vault-A", "IT007"),
  ])
    expect(data.has(other)).toBe(false);
});
test("safe defaults and reordering after a widget vanishes", () => {
  expect(chosen(readBook('{"layouts":[]}'))).toEqual(original);
  expect(chosen(readBook("invalid"))).toEqual(original);
  expect(sorted(["a", "b", "c"], ["gone", "b", "b"])).toEqual(["b", "a", "c"]);
  expect(move(["a", "b", "c"], "a", "c")).toEqual(["b", "c", "a"]);
});
