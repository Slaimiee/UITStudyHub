import "fake-indexeddb/auto";
import { test, expect } from "vitest";
import { local, prepare, unpack } from "./files";
import {
  createRepository,
  purgeOfflineCopy,
  readLegacyBackup,
  selectOfflineOwner,
} from "./storage";
import { blank } from "./study";
import { withSamples } from "./samples";

const a = crypto.randomUUID(),
  b = crypto.randomUUID();
test("tách kho từng tài khoản, khóa kho khi thoát và chỉ xuất bản cũ khi đã chọn chủ", async () => {
  const legacy = createRepository();
  const data = withSamples(blank);
  await legacy.save(data, 0);
  selectOfflineOwner(null);
  expect(() => createRepository()).toThrow();
  await expect(readLegacyBackup()).rejects.toThrow();
  await expect(legacy.load()).rejects.toThrow();
  selectOfflineOwner(a);
  expect((await unpack((await readLegacyBackup())!)).data).toEqual(data);
  const repo = createRepository(),
    files = local;
  expect((await repo.load()).revision).toBe(0);
  const pdf = await prepare(new Blob(["%PDF-1.4\nhello"]), "x.pdf");
  await repo.save(data, 0, [pdf]);
  const delayed = repo.save(blank, 1);
  selectOfflineOwner(b);
  await expect(delayed).rejects.toThrow();
  await expect(files.read(pdf.hash)).rejects.toThrow();
  expect(await local.list()).toEqual([]);
  expect((await createRepository().load()).data).toEqual(blank);
  await expect(purgeOfflineCopy(a, 1)).rejects.toThrow();
  selectOfflineOwner(a);
  expect((await repo.load()).data).toEqual(data);
  await expect(purgeOfflineCopy(a, 2)).rejects.toThrow();
  expect((await local.read(pdf.hash)).size).toBe(pdf.size);
  await purgeOfflineCopy(a, 1);
  expect(await local.list()).toEqual([]);
  await expect(local.read(pdf.hash)).rejects.toThrow();
  expect(await repo.load()).toEqual({ revision: 2, data: blank });
  await expect(repo.save(data, 1)).rejects.toThrow();
  expect((await unpack((await readLegacyBackup())!)).data).toEqual(data);
  expect(() => selectOfflineOwner("../bad")).toThrow();
  await expect(repo.load()).rejects.toThrow();
});
