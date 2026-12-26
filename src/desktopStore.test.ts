import "fake-indexeddb/auto";
import { afterEach, expect, it, vi } from "vitest";
import { prepare, unpack, localProvider, legacyName } from "./files";
import { createRepository, legacyDesktopPack } from "./storage";
import { desktopStore, loadDesktop } from "./desktopStore";
import { blank, parseLibrary } from "./study";
import { fileLimit } from "./resources";
import { withSamples } from "./samples";

const ipc = vi.hoisted(() => vi.fn());
vi.mock("@tauri-apps/api/core", () => ({ invoke: ipc }));

afterEach(() => {
  ipc.mockReset();
  vi.unstubAllEnvs();
});

async function fixture() {
  const data = withSamples(blank);
  const file = await prepare(
    new Blob(["x".repeat(256 * 1024 + 3)]),
    "note.txt",
  );
  data.docs = [
    {
      id: "note",
      course: data.courses[0].id,
      lesson: "",
      title: "Bài",
      source: "Thử",
      rights: "Cá nhân",
      hash: file.hash,
      size: file.size,
      type: file.type,
      name: "note.txt",
      url: "",
      page: 1,
      start: 0,
      end: 0,
      resume: 0,
      memo: "",
    },
  ];
  return { data, file };
}

it("stages distinct blobs in bounded chunks and reads byte ranges with MIME", async () => {
  vi.stubEnv("MODE", "desktop");
  const repo = createRepository();
  const { data, file } = await fixture();
  ipc
    .mockResolvedValueOnce({ revision: 0, data: null })
    .mockResolvedValueOnce(null)
    .mockResolvedValueOnce(null)
    .mockResolvedValueOnce(1);
  expect(await repo.load()).toEqual({ revision: 0, data: blank });
  expect((await repo.save(data, 0, [file, file])).revision).toBe(1);
  expect(ipc.mock.calls.map(([op]) => op)).toEqual([
    "vault_load",
    "vault_stage",
    "vault_stage",
    "vault_save",
  ]);
  expect(ipc.mock.calls[1][1].bytes.length).toBe(256 * 1024);
  expect(ipc.mock.calls[2][1]).toEqual({
    hash: file.hash,
    size: file.size,
    offset: 256 * 1024,
    bytes: [120, 120, 120],
  });
  ipc.mockResolvedValueOnce(new Uint8Array([120]).buffer);
  const blob = await desktopStore.read(file.hash, 2, 3);
  expect(ipc).toHaveBeenLastCalledWith("vault_read", {
    hash: file.hash,
    start: 2,
    end: 3,
  });
  expect(blob.type).toBe(file.blob.type);
  expect(await blob.text()).toBe("x");
});

it("does not commit on transfer failure and refuses corrupt revisions", async () => {
  const { data, file } = await fixture();
  ipc.mockRejectedValueOnce("Không đủ chỗ");
  await expect(desktopStore.write(data, 1, [file])).rejects.toThrow(
    "Không đủ chỗ",
  );
  expect(ipc).toHaveBeenCalledTimes(1);
  ipc.mockResolvedValueOnce({ revision: 5, data: null });
  await expect(loadDesktop()).rejects.toThrow();
  ipc.mockResolvedValueOnce(2);
  await expect(desktopStore.write(data, 2, [])).rejects.toThrow();
});

it("allows more than 256 MiB only in desktop mode", async () => {
  const { data } = await fixture();
  data.docs = Array.from({ length: 5 }, (_, i) => ({
    ...data.docs[0],
    id: "doc" + i,
    hash: String(i).repeat(64),
    size: fileLimit,
  }));
  expect(() => parseLibrary(data)).toThrow();
  vi.stubEnv("MODE", "desktop");
  expect(parseLibrary(data).docs).toHaveLength(5);
});

it("creates a verified backup of the old local IndexedDB without altering it", async () => {
  const { data, file } = await fixture();
  await localProvider(legacyName).write(data, 0, [file]);
  await expect(legacyDesktopPack()).rejects.toThrow();
  vi.stubEnv("MODE", "desktop");
  const copy = await unpack(await legacyDesktopPack());
  expect(copy.data).toEqual(data);
  expect(copy.files[0].hash).toBe(file.hash);
  expect((await localProvider(legacyName).read(file.hash)).size).toBe(
    file.size,
  );
  expect(ipc).not.toHaveBeenCalled();
});
