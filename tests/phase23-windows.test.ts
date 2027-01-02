// A disposable Hybrid service for each process. Real Worker, RPC migration,
// encrypted objects and client. Auth and R2 bindings are always in-process.
import { PGlite } from "@electric-sql/pglite";
import { expect, test, vi } from "vitest";
import { readFile, writeFile, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import worker, { type Env } from "../cloud/worker";
import migration from "../supabase/migrations/20261227000100_hybrid.sql?raw";
import { blank, parseLibrary, type Library } from "../src/study";
import { withSamples } from "../src/samples";
import { prepare, type Payload, pack, unpack } from "../src/files";
import { protect, restore, sha } from "../src/hybrid/encryption";
import { groups } from "../src/hybrid/model";
import { remoteFor } from "../src/hybrid/client";
import {
  apply,
  snapshot,
  stage,
  saveCloudBackup,
  loadCloudBackup,
} from "../src/hybrid/sync";

// Public fixtures, never credentials. A's password exists only during creation.
// The recovery string must never be used for anything other than sample data.
const recovery = btoa("Q".repeat(32));
const sql = "select 'QA-23 Windows' as sample";
const owner = "e76df623-cd27-4abb-ac60-147886cd2048";
const origin = "http://tauri.localhost";
const endpoint = "https://worker.invalid";
const auth = "https://auth.invalid";

async function service(
  run: (ctx: {
    A: ReturnType<typeof remoteFor>;
    B: ReturnType<typeof remoteFor>;
    objects: Map<string, Blob>;
    disconnect: (offline: boolean) => void;
  }) => Promise<void>,
) {
  const db = new PGlite();
  const objects = new Map<string, Blob>();
  const env: Env = {
    APP_ORIGIN: origin,
    ALLOWED_USER_ID: owner,
    SUPABASE_URL: auth,
    SUPABASE_SERVICE_ROLE_KEY: "test-only",
    BUCKET: {
      head: async (key) => objects.get(key) ?? null,
      get: async (key) => {
        const value = objects.get(key);
        return value ? { body: value.stream(), size: value.size } : null;
      },
      put: async (key, body, opts) => {
        expect(opts.onlyIf.get("If-None-Match")).toBe("*");
        if (objects.has(key)) return null;
        const value = await new Response(body).blob();
        if (opts.sha256) expect(await sha(value)).toEqual(opts.sha256);
        objects.set(key, value);
        return { size: value.size };
      },
      delete: async (key) => {
        objects.delete(key);
      },
      list: async ({ prefix }) => ({
        objects: [...objects]
          .filter(([k]) => k.startsWith(prefix))
          .map(([key, b]) => ({ key, size: b.size })),
        truncated: false,
      }),
    },
  };
  let offline = false;
  const tokens = new Set<string>();
  function device() {
    const jwt =
      "test." +
      btoa(JSON.stringify({ session_id: crypto.randomUUID() })) +
      ".dummy";
    tokens.add("Bearer " + jwt);
    return remoteFor(
      { token: () => jwt },
      owner,
      crypto.randomUUID(),
      endpoint,
    );
  }
  try {
    await db.exec(`
      create role anon; create role authenticated; create role service_role;
      create schema auth; create table auth.users(id uuid primary key);
      create schema studyhub_private; create table studyhub_private.owner(user_id uuid primary key);
      insert into auth.users values ('${owner}');
      insert into studyhub_private.owner values ('${owner}');
    `);
    await db.exec(migration);
    await db.exec("set role service_role");
    vi.stubGlobal("fetch", async (input: string | URL, init: RequestInit) => {
      if (offline) throw Error("QA disconnected");
      const url = new URL(input),
        headers = new Headers(init.headers);
      if (url.origin === endpoint) {
        headers.set("Origin", origin);
        return worker.fetch(new Request(url, { ...init, headers }), env);
      }
      expect(url.origin).toBe(auth);
      if (url.pathname === "/auth/v1/user") {
        expect(tokens.has(headers.get("authorization") ?? "")).toBe(true);
        return Response.json({ id: owner });
      }
      if (url.pathname === "/rest/v1/rpc/studyhub_is_owner")
        return Response.json(true);
      expect(url.pathname).toBe("/rest/v1/rpc/studyhub_hybrid");
      const p = JSON.parse(String(init.body));
      try {
        const res = await db.query<{ v: unknown }>(
          "select public.studyhub_hybrid($1,$2,$3,$4,$5) as v",
          [p.p_owner, p.p_session, p.p_device, p.p_action, p.p_payload],
        );
        return Response.json(res.rows[0].v);
      } catch (error) {
        if ((error as { code: string }).code === "42501")
          return new Response(null, { status: 403 });
        throw error;
      }
    });
    await run({
      A: device(),
      B: device(),
      objects,
      disconnect: (value) => {
        offline = value;
      },
    });
  } finally {
    vi.unstubAllGlobals();
    await db.close();
  }
}

type Fixture = {
  bytes: number;
  objects: string[];
  revisions: string[];
  libraryHash: string;
};
const fingerprint = (data: Library) => sha(new Blob([JSON.stringify(data)]));
const bytes = (objects: Map<string, Blob>) =>
  [...objects.values()].reduce((n, file) => n + file.size, 0);

async function send(path: string) {
  await service(async ({ A, objects }) => {
    const text = await prepare(new Blob([sql]), "qa23.sql");
    const sample = withSamples(blank);
    const data = parseLibrary({
      ...sample,
      docs: [
        {
          id: "qa23",
          course: sample.courses[0].id,
          lesson: sample.notes[0].id,
          name: "qa23.sql",
          title: "QA23",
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
    const source = {
      read: async (hash: string) => {
        expect(hash).toBe(text.hash);
        return text.blob;
      },
      list: async () => [text],
    };
    const view = await snapshot(
      A,
      await A.enroll("Windows A"),
      crypto.randomUUID(),
      recovery,
    );
    const plan = await stage(
      A,
      view,
      data,
      { courses: [data.courses[0].id], groups },
      {},
    );
    const upload = await apply(
      A,
      plan,
      {},
      async () => {
        throw Error("unexpected pull");
      },
      source,
    );
    expect(upload.pushed).toBe(groups.length);
    const updated = await snapshot(A, upload.state, recovery);
    const backup = await saveCloudBackup(A, updated, data, source);
    expect(backup.revision).toBe(2);
    expect(backup.used).toBe(bytes(objects));
    expect(backup.hybrid).toBe(backup.used);
    const payload: Fixture = {
      bytes: backup.used,
      libraryHash: await fingerprint(data),
      revisions: [upload.state.digest!, backup.digest!],
      objects: await Promise.all(
        [...objects.values()].map(async (b) =>
          Buffer.from(await b.arrayBuffer()).toString("base64"),
        ),
      ),
    };
    await writeFile(path, JSON.stringify(payload), { flag: "wx" });
    console.log(
      "Windows A: encrypted sample, selected course, full backup",
      payload.bytes,
      "fixture bytes",
    );
  });
}
async function receive(path: string) {
  const payload: Fixture = JSON.parse(await readFile(path, "utf8"));
  await service(async ({ A, B, objects, disconnect }) => {
    // Replay only immutable ciphertext and publication order on a clean service.
    // No DB dumps, local vault, password, session or PGlite state cross machines.
    const first = await A.enroll("Windows A");
    for (const encoded of payload.objects) {
      const blob = new Blob([Uint8Array.from(Buffer.from(encoded, "base64"))]);
      await A.write(await sha(blob), blob);
    }
    expect(payload.revisions).toHaveLength(2);
    for (const [revision, digest] of payload.revisions.entries())
      await A.publish(revision, digest);
    const state = await B.enroll("Windows B");
    expect(state.used).toBe(payload.bytes);
    expect(state.hybrid).toBe(bytes(objects));
    expect(state.devices).toHaveLength(2);
    const view = await snapshot(B, state, recovery);
    const saved = await loadCloudBackup(B, view, view.catalog.backups[0].id);
    expect(await fingerprint(saved.data)).toBe(payload.libraryHash);
    expect(saved.data.courses).toHaveLength(2);
    expect(saved.data.notes.flatMap((n) => n.cards)).toHaveLength(10);
    expect(await saved.files[0].blob.text()).toBe(sql);
    const selected = saved.data.courses[0].id;
    expect(view.catalog.entries).toHaveLength(groups.length);
    expect(
      view.catalog.entries.every((entry) => entry.course === selected),
    ).toBe(true);
    const selection = { courses: [selected], groups };
    const pull = await stage(B, view, blank, selection, {});
    let local: Library = structuredClone(blank);
    const files = new Map<string, Payload>();
    const provider = {
      read: async (hash: string) => files.get(hash)!.blob,
      list: async () => [...files.values()],
    };
    const download = await apply(
      B,
      pull,
      {},
      async (data, docs) => {
        local = data;
        for (const file of docs) files.set(file.hash, file);
      },
      provider,
    );
    expect(local.courses.map((c) => c.id)).toEqual([selected]);
    expect(await provider.read(local.docs[0].hash!).then((b) => b.text())).toBe(
      sql,
    );

    disconnect(true);
    await expect(B.status()).rejects.toThrow("QA disconnected");
    local.notes[0].body += " offline edit";
    const pass = crypto.randomUUID();
    const copy = await protect(await pack(local, provider), pass);
    const reopened = await unpack(await restore(copy, pass));
    expect(reopened.data).toEqual(local);
    expect(await reopened.files[0].blob.text()).toBe(sql);
    disconnect(false);

    const edit = await stage(B, view, reopened.data, selection, download.base);
    const committed = await apply(
      B,
      edit,
      {},
      async () => {
        throw Error("unexpected pull");
      },
      provider,
    );
    expect(committed.pushed).toBe(1);
    expect(committed.state.revision).toBe(3);
    expect(committed.state.used).toBe(bytes(objects));
    await expect(A.publish(2, payload.revisions[0])).rejects.toThrow(
      "Máy khác",
    );
    const revoked = await B.revoke(first.devices[0].id);
    expect(
      revoked.devices.find((d) => d.id === first.devices[0].id)?.revoked,
    ).toBe(true);
    await expect(A.status()).rejects.toThrow("thu hồi");
    await expect(A.read(payload.revisions[1])).rejects.toThrow("thu hồi");
    expect((await B.status()).revision).toBe(3);
    console.log(
      "Windows B: recovered",
      payload.bytes,
      "fixture bytes, offline edit, revision conflict and revocation passed",
    );
  });
}

test("Phase 23 synthetic Hybrid transfer across isolated clients", async () => {
  const mode = process.env.UIT_PHASE23;
  if (mode) {
    const path = process.env.UIT_PHASE23_FILE;
    if (!path || process.platform !== "win32")
      throw Error("Windows and UIT_PHASE23_FILE are required");
    if (mode === "send") return send(path);
    if (mode === "receive") return receive(path);
    throw Error("Expected send or receive");
  }
  const dir = await mkdtemp(join(tmpdir(), "uitstudy-test23-"));
  try {
    const path = join(dir, "exchange.json");
    await send(path);
    await receive(path);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}, 90000);
