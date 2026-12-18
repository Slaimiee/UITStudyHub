import { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, expect, test } from "vitest";
import migration from "../supabase/migrations/20261217000200_groups.sql?raw";

const db = new PGlite();
const [owner, editor, viewer, outsider] = Array.from({ length: 4 }, () =>
  crypto.randomUUID(),
);
beforeAll(async () => {
  await db.exec(`
 create role anon; create role authenticated; create role service_role;
 create schema auth; create schema studyhub_private;
 create table auth.users(id uuid primary key);
 create function auth.uid() returns uuid language sql as $$ select current_setting('test.user')::uuid $$;
 `);
  for (const id of [owner, editor, viewer, outsider])
    await db.query("insert into auth.users values ($1)", [id]);
  await db.exec(migration);
}, 60000);
afterAll(async () => {
  await db.close();
});
async function rpc(actor: string, action: string, params: object = {}) {
  await db.exec("set role authenticated");
  try {
    await db.query("select set_config('test.user',$1,false)", [actor]);
    const result = await db.query<{
      result: {
        id: string;
        body: string;
        passes: { id: string; member: string }[];
        edits: { id: string }[];
        code: string;
        reasons: string[];
      };
    }>("select public.studyhub_groups($1,$2) as result", [
      action,
      JSON.stringify(params),
    ]);
    return result.rows[0].result;
  } finally {
    await db.exec("reset role");
  }
}
async function publish() {
  return (await rpc(owner, "publish", { title: "Bài học", body: "Bản đầu" }))
    .id;
}
async function join(id: string, actor: string, role = "editor") {
  const invite = await rpc(owner, "invite", { id, role, days: 1 });
  await rpc(actor, "join", invite);
  return invite;
}
test("Không cấp API cho khách và không cho phép truy vấn bảng trực tiếp", async () => {
  await db.exec("set role anon");
  try {
    await expect(
      db.query("select public.studyhub_groups('list')"),
    ).rejects.toMatchObject({ code: "42501" });
  } finally {
    await db.exec("reset role");
  }
  await db.exec("set role authenticated");
  try {
    for (const table of ["shared_lessons", "access_passes", "edits", "flags"])
      await expect(
        db.query("select * from studyhub_private." + table),
      ).rejects.toMatchObject({ code: "42501" });
  } finally {
    await db.exec("reset role");
  }
});
test("Mã một lần, quyền chỉ đọc, thu hồi quyền và hết hạn", async () => {
  const id = await publish();
  const invite = await join(id, viewer, "viewer");
  await expect(rpc(outsider, "join", invite)).rejects.toThrow("denied");
  expect(await rpc(viewer, "read", { id })).not.toHaveProperty("passes");
  for (const action of [
    "invite",
    "revoke",
    "approve",
    "reject",
    "propose",
    "restore",
    "remove",
  ])
    await expect(rpc(viewer, action, { id })).rejects.toThrow("denied");
  await expect(rpc(outsider, "read", { id })).rejects.toThrow("denied");
  const pass = (await rpc(owner, "read", { id })).passes[0];
  await rpc(owner, "revoke", { id, item: pass.id });
  await expect(rpc(viewer, "read", { id })).rejects.toThrow("denied");
  await join(id, editor);
  const unused = await rpc(owner, "invite", { id, role: "viewer", days: 1 });
  await db.query(
    "update studyhub_private.access_passes set expires=now()-interval '1 second' where lesson=$1",
    [id],
  );
  await expect(rpc(outsider, "join", unused)).rejects.toThrow("denied");
  await expect(rpc(editor, "read", { id })).rejects.toThrow("denied");
});
test("Duyệt bản cụ thể, không ghi đè khi xung đột phiên bản", async () => {
  const id = await publish();
  await join(id, editor);
  await join(id, outsider);
  await rpc(editor, "propose", { id, base: 1, body: "Mới" });
  const old = (await rpc(owner, "read", { id })).edits[0].id;
  await rpc(editor, "propose", { id, base: 1, body: "Mới hơn" });
  await expect(rpc(owner, "approve", { id, item: old })).rejects.toThrow(
    "conflict",
  );
  const first = (await rpc(owner, "read", { id })).edits[0].id;
  await rpc(outsider, "propose", { id, base: 1, body: "Cạnh tranh" });
  await expect(rpc(editor, "approve", { id, item: first })).rejects.toThrow(
    "denied",
  );
  await rpc(owner, "approve", { id, item: first });
  const updated = await rpc(owner, "read", { id });
  expect(updated.body).toBe("Mới hơn");
  const item = updated.edits[0].id;
  await expect(rpc(owner, "approve", { id, item })).rejects.toThrow("conflict");
  await rpc(owner, "reject", { id, item });
  expect((await rpc(owner, "read", { id })).edits).toHaveLength(0);
});
test("Báo cáo ẩn ngay, chỉ chủ được khôi phục hoặc gỡ", async () => {
  const id = await publish();
  await join(id, viewer, "viewer");
  await join(id, editor);
  await rpc(viewer, "report", { id, reason: "Kiểm tra quyền sử dụng" });
  await expect(rpc(editor, "read", { id })).rejects.toThrow("denied");
  expect((await rpc(owner, "read", { id })).reasons).toEqual([
    "Kiểm tra quyền sử dụng",
  ]);
  await rpc(owner, "restore", { id });
  expect((await rpc(editor, "read", { id })).body).toBe("Bản đầu");
  await rpc(viewer, "report", { id, reason: "Có vấn đề" });
  await rpc(owner, "remove", { id });
  await expect(rpc(viewer, "read", { id })).rejects.toThrow("denied");
  expect(
    (
      await db.query(
        "select outcome from studyhub_private.flags where reason='Có vấn đề'",
      )
    ).rows,
  ).toEqual([{ outcome: "removed" }]);
});
test("Thu hồi quyền sửa loại đề xuất cũ, mời lại không khôi phục quyền cũ", async () => {
  const id = await publish();
  const independent = await publish();
  await join(id, editor);
  await join(independent, editor);
  await rpc(editor, "propose", { id, base: 1, body: "Chưa duyệt" });
  const { edits, passes } = await rpc(owner, "read", { id });
  await expect(
    rpc(owner, "revoke", { id: independent, item: passes[0].id }),
  ).rejects.toThrow("denied");
  await rpc(owner, "revoke", { id, item: passes[0].id });
  expect(await rpc(editor, "list")).not.toContainEqual(
    expect.objectContaining({ id }),
  );
  expect(await rpc(editor, "read", { id: independent })).toMatchObject({
    body: "Bản đầu",
  });
  await expect(
    rpc(editor, "propose", { id, base: 1, body: "Sau thu hồi" }),
  ).rejects.toThrow("denied");
  await join(id, editor, "viewer");
  expect((await rpc(owner, "read", { id })).edits).toEqual([]);
  await expect(
    rpc(owner, "approve", { id, item: edits[0].id }),
  ).rejects.toThrow();
  expect((await rpc(editor, "read", { id })).body).toBe("Bản đầu");
  await expect(
    rpc(editor, "propose", { id, base: 1, body: "Quyền đọc" }),
  ).rejects.toThrow("denied");
});
