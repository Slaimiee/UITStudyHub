import "fake-indexeddb/auto";
import { test, expect, vi } from "vitest";
import { verifiedPurge } from "./verifiedPurge";
import { local, prepare, connect, offlineName } from "./files";
import { createRepository, selectOfflineOwner } from "./storage";
import { blank } from "./study";
import { withSamples } from "./samples";
import type { CloudClient } from "./cloudClient";

async function fixture() {
  const id = crypto.randomUUID();
  selectOfflineOwner(id);
  const repo = createRepository(),
    data = withSamples(blank);
  const f = await prepare(new Blob(["%PDF-test"]), "a.pdf");
  data.docs = [
    {
      id: "a",
      course: data.courses[0].id,
      lesson: "",
      source: "QA",
      rights: "Cá nhân",
      name: "a.pdf",
      type: "PDF",
      url: "",
      title: "test",
      size: f.size,
      hash: f.hash,
      page: 1,
      start: 0,
      end: 0,
      resume: 0,
      memo: "",
    },
  ];
  await repo.save(data, 0, [f]);
  const pull = vi.fn(async () => ({ data, files: [f] }));
  const get = vi.fn(async () => ({ revision: 5, data }));
  const token = vi.fn(() => "active");
  const client = { pull, get, token } as unknown as CloudClient;
  return {
    repo,
    data,
    f,
    pull,
    get,
    token,
    run: () => verifiedPurge(id, data, client, 5),
  };
}
test("xác nhận đủ tệp và đúng phiên bản trước khi dọn", async () => {
  const { run, repo, pull } = await fixture();
  await run();
  expect(pull).toHaveBeenCalledWith(5);
  expect((await repo.load()).data).toEqual(blank);
  expect(await local.list()).toEqual([]);
});
test.each([
  "draft",
  "missing",
  "extra",
  "content",
  "remote",
  "local",
  "logout",
  "offline",
])("giữ kho khi %s", async (cause) => {
  const { repo, data, f, pull, get, token, run } = await fixture();
  if (cause === "draft") data.docs[0].memo = "draft";
  if (cause === "missing") pull.mockResolvedValue({ data, files: [] });
  if (cause === "extra") {
    const db = await connect(offlineName());
    await db.put("blobs", f.blob, "orphan");
    db.close();
  }
  if (cause === "content")
    pull.mockResolvedValue({
      data,
      files: [{ ...f, blob: new Blob(["%PDF-fail"]) }],
    });
  if (cause === "remote") get.mockResolvedValue({ data, revision: 6 });
  if (cause === "offline") get.mockRejectedValue(Error("offline"));
  if (cause === "local" || cause === "logout")
    get.mockImplementation(async () => {
      if (cause === "local") await repo.save(data, 1);
      else token.mockReturnValue("changed");
      return { data, revision: 5 };
    });
  await expect(run()).rejects.toThrow();
  expect((await repo.load()).data.docs[0].hash).toBe(f.hash);
  expect((await local.read(f.hash)).size).toBe(f.size);
});
