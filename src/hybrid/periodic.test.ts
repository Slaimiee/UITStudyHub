import { withSamples } from "../samples";
import { blank } from "../study";
import { archive, extract } from "./archive";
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

test("encrypted scheduled copy keeps all ten lesson cards separate from exam questions", async () => {
  const data = withSamples(blank);
  const pass = "fixture-passphrase-only";
  const saved = await commitCopy(
    "cards",
    undefined,
    await protectWithKeys(await archive(data), await createKeys(pass)),
    () => true,
  );
  const copy = await extract(await restore(saved.body, pass));
  expect(copy.data.notes.flatMap((note) => note.cards)).toHaveLength(10);
  expect(copy.data.questions).toHaveLength(0);
  expect(copy.data.notes).toEqual(data.notes);
}, 15000);
