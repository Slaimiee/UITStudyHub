import { readFile, writeFile, mkdtemp, unlink, rmdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it } from "vitest";
import { examples, renderers } from "../src/extensions/examples";
import {
  compilePackage,
  packageDigest,
  readPackage,
  sharePackage,
} from "../src/extensions/sdk";
import { createStore } from "../src/extensions/store";

// Exercise actual file bytes across the SDK boundary without opening a native
// picker or using the signed-in profile. Both scopes share the same adapter.
function isolatedStores() {
  const records = new Map<string, string>();
  return (scope: string) =>
    createStore(scope, renderers, {
      getItem: (key) => records.get(key) ?? null,
      setItem: (key, value) => {
        records.set(key, value);
      },
    });
}

it.each(examples)(
  "moves $manifest.id via disk without sharing state or grants",
  async (sample) => {
    const open = isolatedStores();
    const sender = open("qa/source");
    const pkg = compilePackage(sample, renderers);
    const { id, permissions } = pkg.manifest;
    const digest = await packageDigest(pkg);
    sender.commit({
      action: "install",
      source: "catalog",
      pkg,
      approved: permissions,
      digest,
    });
    sender.commit({
      action: "save",
      id,
      digest,
      value: { answer: "qa-private-answer" },
    });
    const shared = sharePackage(sender.state.entries[0].pkg);
    expect(shared.name).toBe(id + "-" + pkg.manifest.version + ".uitext");
    expect(shared.text).not.toContain("qa-private-answer");
    const dir = await mkdtemp(join(tmpdir(), "uitext-qa-"));
    const path = join(dir, shared.name);
    try {
      await writeFile(path, shared.text, { flag: "wx" });
      const bytes = await readFile(path);
      const imported = compilePackage(
        await readPackage([new File([bytes], shared.name)]),
        renderers,
      );
      const received = await packageDigest(imported);
      expect(received).toBe(digest);
      const recipient = open("qa/recipient");
      const change = {
        action: "install",
        source: "file",
        pkg: imported,
        digest: received,
        approved: permissions,
      } as const;
      for (const omitted of permissions) {
        expect(() =>
          recipient.commit({
            ...change,
            approved: permissions.filter((p) => p !== omitted),
          }),
        ).toThrow(/duyệt đủ quyền/);
        expect(open("qa/recipient").state.entries).toHaveLength(0);
      }
      recipient.commit(change);
      expect(open("qa/recipient").state.entries[0]).toMatchObject({
        digest,
        source: "file",
        value: null,
        enabled: true,
      });
      recipient.commit({
        action: "save",
        id,
        digest,
        value: { private: "qa-local-only" },
      });
      const updated = compilePackage(
        { ...imported, manifest: { ...imported.manifest, version: "2.0.0" } },
        renderers,
      );
      const next = await packageDigest(updated);
      expect(next).not.toBe(digest);
      recipient.commit({ ...change, pkg: updated, digest: next });
      recipient.commit({ action: "fault", id, digest: next });
      const recovered = open("qa/recipient");
      expect(recovered.state.safe).toBe(true);
      expect(open("qa/source").state.safe).toBe(false);
      expect(() =>
        recovered.commit({ action: "rollback", id, approved: [] }),
      ).toThrow(/duyệt đủ quyền/);
      recovered.commit({ action: "rollback", id, approved: permissions });
      expect(recovered.state.entries[0]).toMatchObject({
        digest,
        enabled: false,
        value: { private: "qa-local-only" },
      });
      expect(() =>
        recovered.commit({ action: "toggle", id, enabled: true }),
      ).toThrow(/an toàn/);
      recovered.commit({ action: "safe", safe: false });
      recovered.commit({ action: "toggle", id, enabled: true });
      recovered.commit({ action: "remove", id });
      expect(open("qa/recipient").backup).not.toContain("qa-local-only");
      recovered.commit(change);
      expect(open("qa/recipient").state.entries[0]).toMatchObject({
        value: null,
        previous: undefined,
      });
      expect(open("qa/source").state.entries[0].value).toEqual({
        answer: "qa-private-answer",
      });
    } finally {
      await unlink(path).catch((error) => {
        if (error.code !== "ENOENT") throw error;
      });
      await rmdir(dir);
    }
  },
);

it("rejects mixed and nested SDK folders even when the names look valid", async () => {
  function fromFolder(relative: string) {
    const file = new File(["{}"], relative.split("/").at(-1)!);
    return Object.defineProperty(file, "webkitRelativePath", {
      value: relative,
    });
  }
  const manifest = fromFolder("course/manifest.json");
  await expect(
    readPackage([manifest, fromFolder("other/view.json")]),
  ).rejects.toThrow(/Thư mục/);
  await expect(
    readPackage([manifest, fromFolder("course/nested/view.json")]),
  ).rejects.toThrow(/thư mục con/);
});
