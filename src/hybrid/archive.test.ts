import { test, expect } from "vitest";
import {
  archive,
  extrasFor,
  extract,
  checkedPackage,
  importLayouts,
} from "./archive";
import { blank } from "../study";
import { starter, packageDigest, compilePackage } from "../extensions/sdk";
import { createStore } from "../extensions/store";
import { prefKey, readBook, storeBook } from "../layout";
function memory() {
  const data = new Map<string, string>();
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => data.set(k, v),
  };
}
test("encrypted backup payload supports scoped layouts and packages without auto-installing or granting permissions", async () => {
  const source = memory(),
    target = memory();
  const store = createStore("first", {}, source);
  const pkg = compilePackage(starter);
  const digest = await packageDigest(pkg);
  store.commit({
    action: "install",
    source: "catalog",
    pkg,
    digest,
    approved: pkg.manifest.permissions,
  });
  storeBook(source, prefKey("first"), readBook(null));
  const options = extrasFor(blank, "first", {}, source);
  expect(extrasFor(blank, "other", {}, source).packages).toHaveLength(0);
  expect((await extract(await archive(blank))).extras).toBeUndefined();
  const copy = await extract(await archive(blank, undefined, options));
  expect(copy.data).toEqual(blank);
  expect(importLayouts(copy.extras!, blank, "second", target)).toBe(1);
  expect(importLayouts(copy.extras!, blank, "second", target)).toBe(0);
  const item = copy.extras!.packages[0];
  expect(await checkedPackage(item, {})).toEqual(pkg);
  expect(createStore("second", {}, target).state.entries).toEqual([]);
  await expect(
    checkedPackage({ ...item, digest: "0".repeat(64) }, {}),
  ).rejects.toThrow();
  await expect(
    checkedPackage({ ...item, pkg: { manifest: { sdk: 999 } } }, {}),
  ).rejects.toThrow();
  await expect(extract(new Blob(["UITX1xxxx"]))).rejects.toThrow();
});
