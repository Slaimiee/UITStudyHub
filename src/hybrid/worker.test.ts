import { snapshot, saveCloudBackup, loadCloudBackup } from "./sync";
import { recoveryCode } from "./encryption";
import { withSamples } from "../samples";
import { blank } from "../study";
import { PGlite } from "@electric-sql/pglite";
import { test, expect, vi } from "vitest";
import migration from "../../supabase/migrations/20261227000100_hybrid.sql?raw";
import worker, { type Env } from "../../cloud/worker";
import { remoteFor } from "./client";
import { sha } from "./encryption";
import { bucketLimit } from "../resources";

test("hybrid Worker, private R2 quota and SQL CAS reject stale or revoked sessions and cross-account access", async () => {
  const db = new PGlite();
  const owner = crypto.randomUUID(),
    stranger = crypto.randomUUID(),
    one = crypto.randomUUID(),
    two = crypto.randomUUID();
  const origin = "https://qa.invalid";
  function token() {
    return (
      "header." +
      btoa(JSON.stringify({ session_id: crypto.randomUUID() })) +
      ".signature"
    );
  }
  const jwtA = token(),
    jwtB = token(),
    jwtOut = token();
  const objects = new Map<string, Blob>();
  const env: Env = {
    APP_ORIGIN: origin,
    ALLOWED_USER_ID: owner,
    SUPABASE_URL: "https://auth.invalid",
    SUPABASE_SERVICE_ROLE_KEY: "server-only",
    BUCKET: {
      head: async (key) => objects.get(key) ?? null,
      get: async (key) => {
        const b = objects.get(key);
        return b ? { body: b.stream(), size: b.size } : null;
      },
      put: async (key, body, opts) => {
        expect(opts.onlyIf.get("If-None-Match")).toBe("*");
        if (objects.has(key)) return null;
        const b = await new Response(body).blob();
        if (opts.sha256) expect(await sha(b)).toBe(opts.sha256);
        objects.set(key, b);
        return { size: b.size };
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
  try {
    await db.exec(`
    create role anon; create role authenticated;create role service_role;
    create schema auth;create table auth.users(id uuid primary key);
    create schema studyhub_private;create table studyhub_private.owner(user_id uuid primary key);
    insert into auth.users values ('${owner}'),('${stranger}');
    insert into studyhub_private.owner values ('${owner}');
  `);
    await db.exec(migration);
    const query = "select public.studyhub_hybrid($1,$2,$3,$4,$5) as val";
    for (const role of ["anon", "authenticated"]) {
      await db.exec("set role " + role);
      await expect(
        db.query(query, [owner, one, one, "enroll", '{"label":"x"}']),
      ).rejects.toMatchObject({ code: "42501" });
      await db.exec("reset role");
    }
    await db.exec("set role service_role");
    await expect(
      db.query(query, [stranger, one, one, "enroll", '{"label":"x"}']),
    ).rejects.toMatchObject({ code: "42501" });
    vi.stubGlobal("fetch", async (input: URL | string, init: RequestInit) => {
      const u = new URL(input),
        headers = new Headers(init.headers);
      if (u.hostname === "worker.invalid") {
        headers.set("Origin", origin);
        return worker.fetch(new Request(u, { ...init, headers }), env);
      }
      expect(u.hostname).toBe("auth.invalid");
      const authorization = headers.get("authorization");
      if (u.pathname === "/auth/v1/user") {
        return Response.json({
          id: authorization === "Bearer " + jwtOut ? stranger : owner,
        });
      }
      if (u.pathname === "/rest/v1/rpc/studyhub_is_owner")
        return Response.json(true);
      expect(u.pathname).toBe("/rest/v1/rpc/studyhub_hybrid");
      expect(authorization).toBe("Bearer server-only");
      const a = JSON.parse(String(init.body));
      try {
        const res = await db.query<{ val: unknown }>(query, [
          a.p_owner,
          a.p_session,
          a.p_device,
          a.p_action,
          a.p_payload,
        ]);
        return Response.json(res.rows[0].val);
      } catch (e) {
        if ((e as { code: string }).code === "42501")
          return new Response(null, { status: 403 });
        throw e;
      }
    });
    const endpoint = "https://worker.invalid";
    const client = (jwt: string, device: string) =>
      remoteFor({ token: () => jwt }, owner, device, endpoint);
    const A = client(jwtA, one),
      B = client(jwtB, two);
    await expect(client(jwtOut, one).enroll("other")).rejects.toThrow();
    await expect(A.status()).rejects.toThrow();
    const failInventory = () =>
      vi
        .spyOn(env.BUCKET, "list")
        .mockRejectedValueOnce(new Error("inventory unavailable"));
    failInventory();
    await expect(A.enroll("A")).rejects.toThrow();
    await expect(A.status()).rejects.toThrow();
    const state = await A.enroll("A");
    expect(state.devices).toHaveLength(1);
    expect((await B.enroll("B")).devices).toHaveLength(2);
    const file = new Blob(["test ciphertext"]),
      hash = await sha(file);
    await expect(A.publish(0, hash)).rejects.toThrow();
    objects.set(owner + "/legacy", { size: bucketLimit } as Blob);
    await expect(A.write(hash, file)).rejects.toThrow("hạn mức");
    expect(objects.has(owner + "/.upload-lock")).toBe(false);
    objects.set(owner + "/legacy", { size: 33 } as Blob);
    await A.write(hash, file);
    failInventory();
    await expect(A.publish(0, hash)).rejects.toThrow();
    expect((await A.status()).revision).toBe(0);
    const startState = await A.status();
    expect(startState.used).toBe(33 + file.size);
    expect(startState.hybrid).toBe(file.size);
    const code = recoveryCode();
    const initial = await snapshot(
      A,
      startState,
      "qa-password-for-worker",
      code,
    );
    const sample = withSamples(blank);
    const saved = await saveCloudBackup(A, initial, sample);
    expect(saved.history[0].digest).toBe(saved.digest);
    expect(saved.used).toBe(
      Array.from(objects.values()).reduce((n, b) => n + b.size, 0),
    );
    expect(saved.hybrid).toBe(saved.used - 33);
    const view = await snapshot(B, await B.status(), code);
    const restored = await loadCloudBackup(B, view, view.catalog.backups[0].id);
    expect(restored.data).toEqual(sample);
    expect(restored.data.notes.flatMap((n) => n.cards)).toHaveLength(10);
    expect(saved.revision).toBe(1);
    await expect(B.publish(0, hash)).rejects.toThrow("Máy khác");
    expect(await (await B.read(hash)).text()).toBe("test ciphertext");
    failInventory();
    await expect(A.revoke(two)).rejects.toThrow();
    expect((await B.status()).revision).toBe(1);
    await A.revoke(two);
    await expect(B.read(hash)).rejects.toThrow();
    await expect(B.status()).rejects.toThrow();
    await expect(
      client(jwtB, crypto.randomUUID()).enroll("replace"),
    ).rejects.toThrow();
    expect((await A.status()).devices.find((d) => d.id === two)?.revoked).toBe(
      true,
    );
    const request = (site: string) =>
      new Request(endpoint + "/hybrid/status", {
        method: "OPTIONS",
        headers: { origin: site },
      });
    expect(
      (await worker.fetch(request("https://malicious.invalid"), env)).status,
    ).toBe(403);
    expect(
      (await worker.fetch(request("http://tauri.localhost"), env)).status,
    ).toBe(204);
  } finally {
    vi.unstubAllGlobals();
    await db.close();
  }
}, 60000);
