import { expect, test } from "vitest";
import { blank, parseLibrary, type Library } from "../study";
import { prepare, pack, unpack, type Payload } from "../files";
import type { Status, Remote } from "./client";
import {
  apply,
  snapshot,
  stage,
  saveCloudBackup,
  loadCloudBackup,
} from "./sync";
import { groups, keyOf, merge } from "./model";
import { protect, restore, recoveryCode } from "./encryption";
const pass = "test passphrase 2026";
const scope = { courses: ["c"], groups };
const course = {
  id: "c",
  code: "IT004",
  name: "Môn thử",
  term: "HK1",
  archived: false,
  chapters: [{ id: "h", name: "Giới thiệu" }],
};
const data = parseLibrary({
  ...blank,
  courses: [
    course,
    {
      ...course,
      id: "other",
      name: "Môn riêng",
      chapters: [{ id: "other", name: "Chương khác" }],
    },
  ],
  notes: [
    {
      chapter: "h",
      id: "n",
      title: "HAVING",
      body: "Nội dung thử",
      position: 0,
      cards: [],
    },
  ],
  readLessons: ["n"],
});
class Fake implements Remote {
  objects = new Map<string, Blob>();
  downloads: string[] = [];
  state: Status = {
    owner: crypto.randomUUID(),
    revision: 0,
    digest: null,
    used: 0,
    hybrid: 0,
    limit: 10000000,
    devices: [],
    history: [],
  };
  async status() {
    return structuredClone(this.state);
  }
  async read(hash: string) {
    this.downloads.push(hash);
    return this.objects.get(hash)!;
  }
  async write(hash: string, file: Blob) {
    this.objects.set(hash, file);
  }
  async publish(expected: number, digest: string) {
    expect(expected).toEqual(this.state.revision);
    this.state.revision++;
    this.state.digest = digest;
    return this.status();
  }
}
const device = () => {
  const blobs = new Map<string, Payload>();
  return {
    read: async (hash: string) => blobs.get(hash)!.blob,
    list: async () => [...blobs.values()],
    blobs,
  };
};
test("encrypted compressed vault restores a verified file by recovery key, rejects tamper, truncation and incorrect password", async () => {
  const source = device();
  const text = await prepare(new Blob(["select 1"]), "demo.sql");
  source.blobs.set(text.hash, text);
  const full = parseLibrary({
    ...data,
    docs: [
      {
        id: "d",
        name: "demo.sql",
        course: "c",
        lesson: "n",
        title: "SQL",
        source: "Tệp",
        rights: "Cá nhân",
        page: 1,
        start: 0,
        end: 0,
        resume: 0,
        memo: "",
        url: "",
        type: text.type,
        size: text.size,
        hash: text.hash,
      },
    ],
  });
  const code = recoveryCode();
  const sealed = await protect(await pack(full, source), pass, code);
  expect(await sealed.text()).not.toContain("HAVING");
  const copy = await unpack(await restore(sealed, code));
  expect(copy.data).toEqual(full);
  expect(await copy.files[0].blob.text()).toEqual("select 1");
  await expect(restore(sealed, "incorrect")).rejects.toThrow();
  await expect(restore(sealed.slice(0, -1), pass)).rejects.toThrow();
  const bytes = new Uint8Array(await sealed.arrayBuffer());
  bytes[bytes.length - 1] ^= 1;
  await expect(restore(new Blob([bytes]), pass)).rejects.toThrow();
  const online = new Fake();
  await saveCloudBackup(
    online,
    await snapshot(online, await online.status(), pass, code),
    full,
    source,
  );
  const loaded = await snapshot(online, await online.status(), code);
  const same = await loadCloudBackup(
    online,
    loaded,
    loaded.catalog.backups[0].id,
  );
  expect(same.data).toEqual(full);
  expect(await same.files[0].blob.text()).toEqual("select 1");
  const p = await stage(online, loaded, full, scope, {});
  await apply(online, p, {}, async () => {}, source);
  const latest = await snapshot(online, await online.status(), pass);
  const syncPlan = await stage(online, latest, blank, scope, {});
  const target = device();
  await apply(
    online,
    syncPlan,
    {},
    async (next, files) => {
      expect(next.docs[0].id).toBe("d");
      expect(await files[0].blob.text()).toBe("select 1");
    },
    target,
  );
}, 30000);
test("two offline devices reconcile selected data with explicit choices, unchanged sections do not transfer", async () => {
  const server = new Fake();
  const a = device(),
    b = device();
  const start = await snapshot(server, await server.status(), pass);
  const first = await stage(server, start, data, scope, {});
  const upload = await apply(server, first, {}, async () => {}, a);
  expect(upload.pushed).toBe(5);
  const snap = await snapshot(server, await server.status(), pass);
  expect(snap.catalog.entries.every((e) => e.course === "c")).toBe(true);
  const initial = await stage(server, snap, blank, scope, {});
  let second: Library = structuredClone(blank);
  const pull = await apply(
    server,
    initial,
    {},
    async (d) => {
      second = d;
    },
    b,
  );
  expect(second.courses).toHaveLength(1);
  expect(second.notes[0].title).toBe("HAVING");
  server.downloads = [];
  const same = await stage(server, snap, second, scope, pull.base);
  expect((await apply(server, same, {}, async () => {}, b)).pushed).toBe(0);
  expect(server.downloads).toEqual([]);
  const offlineA = structuredClone(data);
  offlineA.notes[0].title = "Máy A";
  second.notes[0].title = "Máy B";
  const editA = await stage(server, snap, offlineA, scope, upload.base);
  const editB = await stage(server, snap, second, scope, pull.base);
  const previous = server.objects.size;
  expect((await apply(server, editA, {}, async () => {}, a)).pushed).toBe(1);
  expect(server.objects.size - previous).toBe(2);
  await expect(apply(server, editB, {}, async () => {}, b)).rejects.toThrow(
    "Máy khác",
  );
  const latest = await snapshot(server, await server.status(), pass);
  const both = await stage(server, latest, second, scope, pull.base);
  expect(both.rows.filter((r) => r.decision === "conflict")).toHaveLength(1);
  expect(() => merge(second, both.rows, {})).toThrow("Cần chọn");
  expect(second.notes[0].title).toBe("Máy B");
  const key = keyOf("c", "lessons");
  expect(merge(second, both.rows, { [key]: "local" }).notes[0].title).toBe(
    "Máy B",
  );
  await apply(
    server,
    both,
    { [key]: "remote" },
    async (d) => {
      second = d;
    },
    b,
  );
  expect(second.notes[0].title).toBe("Máy A");
  await expect(
    snapshot(server, { ...latest.state, owner: crypto.randomUUID() }, pass),
  ).rejects.toThrow();
}, 30000);
test("selected groups cannot overwrite unselected private courses", async () => {
  const server = new Fake();
  const snap = await snapshot(server, await server.status(), pass);
  const p = await stage(
    server,
    snap,
    data,
    { courses: ["c"], groups: ["lessons"] },
    {},
  );
  expect(p.rows.map((r) => r.group)).toEqual(["core", "lessons"]);
  const contaminated = structuredClone(data);
  contaminated.notes[0].chapter = "other";
  const rows = p.rows.map((r) => ({
    ...r,
    decision: "remote" as const,
    remote:
      r.group === "lessons"
        ? { notes: contaminated.notes, readLessons: [] }
        : r.local,
  }));
  expect(() => merge(data, rows, {})).toThrow();
});
