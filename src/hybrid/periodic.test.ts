import "fake-indexeddb/auto";
import { test, expect } from "vitest";
import { commitCopy, latest } from "./periodic";
import { createKeys, protectWithKeys, restore } from "./encryption";
test("scheduled encrypted snapshots preserve a newer copy across windows, cancellations and account changes", async () => {
  const pass = "test-only-passphrase";
  const keys = await createKeys(pass);
  const body = await protectWithKeys(new Blob(["one"]), keys);
  const a = await commitCopy("one", undefined, body, () => true);
  expect(await latest("two")).toBeUndefined();
  const newer = await protectWithKeys(new Blob(["two"]), keys);
  await expect(
    commitCopy("one", a.serial, newer, () => false),
  ).rejects.toThrow();
  expect((await latest("one"))?.serial).toBe(a.serial);
  await commitCopy("one", a.serial, newer, () => true);
  await expect(commitCopy("one", a.serial, body, () => true)).rejects.toThrow();
  expect(await (await restore((await latest("one"))!.body, pass)).text()).toBe(
    "two",
  );
}, 15000);
