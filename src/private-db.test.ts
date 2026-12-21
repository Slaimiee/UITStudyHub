import { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, expect, test } from "vitest";
import library from "../supabase/migrations/20261217000100_private_library.sql?raw";
import groups from "../supabase/migrations/20261217000200_groups.sql?raw";
import migration from "../supabase/migrations/20261222000100_private_owner.sql?raw";

const db = new PGlite();
const owner = crypto.randomUUID(),
  other = crypto.randomUUID();
const pending = crypto.randomUUID();
const data = { version: 5, courses: [], notes: [], docs: [] };
const denied = { code: "42501" };
async function query(sql: string, args: unknown[] = []) {
  const result = await db.query<{ value: unknown }>(sql, args);
  return result.rows[0]?.value;
}
async function login(id: string) {
  await db.exec("set role authenticated");
  await query("select set_config('test.user',$1,false)", [id]);
}
const check = () => query("select public.studyhub_is_owner() as value");
const provision = (id: string) =>
  query("select public.studyhub_provision_owner($1) as value", [id]);
const read = (id: string) =>
  query("select public.studyhub_read($1) as value", [id]);
const save = (id: string, revision: number) =>
  query("select public.studyhub_save($1,$2,$3) as value", [id, revision, data]);
const list = () => query("select public.studyhub_groups('list') as value");

beforeAll(async () => {
  await db.exec(`
    create role anon;
    create role authenticated;
    create role service_role bypassrls;
    create schema auth;
    create table auth.users(id uuid primary key, email_confirmed_at timestamptz);
    create function auth.uid() returns uuid language sql as $$
      select current_setting('test.user',true)::uuid
    $$;
  `);
  await query("insert into auth.users values ($1,now()),($2,now()),($3,null)", [
    owner,
    other,
    pending,
  ]);
  await db.exec(library);
  await db.exec(groups);
  await save(owner, 0);
  await db.exec(migration);
}, 60000);
afterAll(async () => {
  await db.close();
});

test("Private mặc định khóa, chỉ cấp một lần cho tài khoản đã xác minh", async () => {
  await db.exec("set role anon");
  await expect(check()).rejects.toMatchObject(denied);
  await expect(list()).rejects.toMatchObject(denied);
  await expect(provision(owner)).rejects.toMatchObject(denied);
  await login(owner);
  expect(await check()).toBe(false);
  await expect(list()).rejects.toMatchObject(denied);
  await expect(provision(owner)).rejects.toMatchObject(denied);
  await db.exec("set role service_role");
  await expect(read(owner)).rejects.toMatchObject(denied);
  await expect(save(owner, 1)).rejects.toMatchObject(denied);
  await expect(provision(pending)).rejects.toMatchObject(denied);
  expect(await provision(owner)).toBe(true);
  expect(await provision(owner)).toBe(true);
  await expect(provision(other)).rejects.toMatchObject(denied);
  expect(await read(owner)).toEqual({ revision: 1, data });
  expect(await save(owner, 1)).toEqual({ revision: 2 });
  await expect(read(other)).rejects.toMatchObject(denied);
  await expect(save(other, 0)).rejects.toMatchObject(denied);
  for (const sql of [
    "select * from studyhub_private.owner",
    "select * from studyhub_private.library",
    "update studyhub_private.library set revision=10",
    "select studyhub_private.studyhub_read(null)",
    "select studyhub_private.studyhub_save(null,0,null)",
    "select studyhub_private.studyhub_groups('list')",
  ])
    await expect(query(sql)).rejects.toMatchObject(denied);
  await login(other);
  expect(await check()).toBe(false);
  await expect(list()).rejects.toMatchObject(denied);
  await expect(
    query("select public.studyhub_groups('publish')"),
  ).rejects.toMatchObject(denied);
  await login(owner);
  expect(await check()).toBe(true);
  expect(await list()).toEqual([]);
  await expect(read(owner)).rejects.toMatchObject(denied);
  await expect(save(owner, 2)).rejects.toMatchObject(denied);
  await expect(
    query("select * from studyhub_private.owner"),
  ).rejects.toMatchObject(denied);
  await db.exec("reset role");
  await query("delete from auth.users where id=$1", [owner]);
  await login(owner);
  expect(await check()).toBe(false);
  await expect(list()).rejects.toMatchObject(denied);
});
