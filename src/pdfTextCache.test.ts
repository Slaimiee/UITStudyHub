import { expect, test, vi } from "vitest";
import { PdfTextCache } from "./pdfTextCache";
import { maxPages } from "./knowledge";

test("repeated queries reuse verified PDF pages and preserve blank page positions", async () => {
  const cache = new PdfTextCache();
  const extract = vi.fn(async () => ["", "SQL"]);
  await cache.read("v1", 2, extract);
  expect(await cache.read("v1", 1, extract)).toBeUndefined();
  expect(await cache.read("v1", 2, extract)).toEqual(["", "SQL"]);
  expect(extract).toHaveBeenCalledTimes(1);
  await cache.read("v2", 2, extract);
  expect(extract).toHaveBeenCalledTimes(2);
});

test("failed, cancelled and oversized reads never poison later queries", async () => {
  const cache = new PdfTextCache(3);
  await expect(
    cache.read("x", 1, async () => {
      throw Error("pdf");
    }),
  ).rejects.toThrow("pdf");
  await cache.read("x", 1, async () => undefined);
  await cache.read("x", 1, async () => ["too big"]);
  expect(await cache.read("x", 1, async () => ["new"])).toEqual(["new"]);
});

test("evicts least recently used documents on either limit", async () => {
  const cache = new PdfTextCache(2);
  const load = (id: string) => cache.read(id, maxPages, async () => [id]);
  await load("a");
  await load("b");
  await load("a");
  await load("c");
  const miss = vi.fn(async () => ["b"]);
  await cache.read("a", 1, miss);
  expect(miss).not.toHaveBeenCalled();
  await cache.read("b", 1, miss);
  expect(miss).toHaveBeenCalledOnce();
  await cache.read("empty", maxPages, async () => Array(maxPages).fill(""));
  await cache.read("b", 1, miss);
  expect(miss).toHaveBeenCalledTimes(2);
});
