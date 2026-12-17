import { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, expect, test, vi } from "vitest";
import migration from "../supabase/migrations/20261217000100_private_library.sql?raw";
import { readState, saveState } from "../cloud/postgres";
import { blank } from "./study";

const db = new PGlite();
const owner = "00000000-0000-4000-8000-000000000001";
const other = "00000000-0000-4000-8000-000000000002";
const env = {
  SUPABASE_URL: "https://test.invalid",
  SUPABASE_SERVICE_ROLE_KEY: "local-only",
};
beforeAll(async () => {
  await db.exec(`
 create role anon;
 create role authenticated;
 create role service_role;
 create schema auth;
 create table auth.users(id uuid primary key);
 insert into auth.users values ('${owner}'),('${other}');
 `);
  await db.exec(migration);
}, 60000);
afterAll(async () => {
  await db.close();
});
test("API cá nhân và khách không được đọc, sửa bảng hoặc gọi RPC", async () => {
  for (const role of ["anon", "authenticated"]) {
    await db.exec("set role " + role);
    try {
      for (const sql of [
        "select * from studyhub_private.library",
        "delete from studyhub_private.library",
        `select public.studyhub_read('${owner}')`,
        `select public.studyhub_save('${owner}',0,'{}')`,
      ])
        await expect(db.query(sql)).rejects.toMatchObject({ code: "42501" });
    } finally {
      await db.exec("reset role");
    }
  }
  const result = await db.query(
    "select relrowsecurity from pg_class where oid='studyhub_private.library'::regclass",
  );
  expect(result.rows).toEqual([{ relrowsecurity: true }]);
});
test("Worker gọi đúng RPC, chặn phiên cũ và giữ kho độc lập theo chủ sở hữu", async () => {
  await db.exec("set role service_role");
  const bridge = vi.fn(async (url: URL, init: RequestInit) => {
    expect(url.origin).toBe(env.SUPABASE_URL);
    expect(init.method).toBe("POST");
    expect(new Headers(init.headers).get("authorization")).toBe(
      "Bearer local-only",
    );
    const args = JSON.parse(String(init.body));
    const read = url.pathname === "/rest/v1/rpc/studyhub_read";
    if (!read) expect(url.pathname).toBe("/rest/v1/rpc/studyhub_save");
    const result = read
      ? await db.query<{ payload: unknown }>(
          "select public.studyhub_read($1) as payload",
          [args.p_owner],
        )
      : await db.query<{ payload: unknown }>(
          "select public.studyhub_save($1,$2,$3) as payload",
          [args.p_owner, args.p_expected, JSON.stringify(args.p_data)],
        );
    return Response.json(result.rows[0].payload);
  });
  vi.stubGlobal("fetch", bridge);
  try {
    expect(await readState(env, owner)).toEqual({ revision: 0, data: null });
    expect(await saveState(env, owner, 9, blank)).toBeNull();
    expect(await saveState(env, owner, 0, blank)).toBe(1);
    expect(await saveState(env, owner, 0, blank)).toBeNull();
    const second = {
      ...blank,
      courses: [
        {
          id: "s",
          code: "IT004",
          name: "Dữ liệu",
          term: "HK1",
          archived: false,
          chapters: [{ id: "h", name: "Mở đầu" }],
        },
      ],
    };
    expect(await saveState(env, owner, 1, second)).toBe(2);
    expect(await saveState(env, owner, 1, blank)).toBeNull();
    expect(await saveState(env, other, 0, blank)).toBe(1);
    expect(await readState(env, other)).toEqual({ revision: 1, data: blank });
    expect(await readState(env, owner)).toEqual({ revision: 2, data: second });
    await db.exec("reset role");
    await db.query("delete from auth.users where id=$1", [owner]);
    await db.exec("set role service_role");
    expect(await readState(env, owner)).toEqual({ revision: 0, data: null });
    expect(await readState(env, other)).toEqual({ revision: 1, data: blank });
    await expect(saveState(env, owner, 0, blank)).rejects.toMatchObject({
      code: "23503",
    });
  } finally {
    vi.unstubAllGlobals();
    await db.exec("reset role");
  }
}, 30000);
