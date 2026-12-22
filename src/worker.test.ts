import { PGlite } from "@electric-sql/pglite";
import migration from "../supabase/migrations/20261217000100_private_library.sql?raw";
import { afterEach, expect, test, vi } from "vitest";
import worker, { type Env } from "../cloud/worker";
import { blank } from "./study";
import { bucketLimit, fileLimit } from "./resources";

const owner = "00000000-0000-4000-8000-000000000001",
  origin = "https://study.invalid";
const hash = "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad";
const path = "/files/" + hash;
afterEach(() => vi.unstubAllGlobals());

function fixture(db?: PGlite) {
  const store = new Map<string, Blob>();
  const backend = vi.fn(async (input: URL, init: RequestInit) => {
    const headers = new Headers(init.headers);
    if (input.pathname === "/auth/v1/user") {
      const auth = headers.get("authorization");
      if (auth === "Bearer bad") return new Response(null, { status: 401 });
      return Response.json({
        id: auth === "Bearer valid" ? owner : "outsider",
      });
    }
    if (input.pathname === "/rest/v1/rpc/studyhub_is_owner") {
      if (
        headers.get("authorization") !== "Bearer valid" ||
        headers.get("apikey") !== "private-server-key" ||
        init.method !== "POST" ||
        init.body !== "{}"
      )
        throw Error("Unexpected owner check");
      return Response.json(true);
    }
    if (headers.get("authorization") !== "Bearer private-server-key")
      throw Error("auth");
    const payload = JSON.parse(String(init.body));
    if (payload.p_owner !== owner) throw Error("owner");
    if (db) {
      const result = input.pathname.endsWith("studyhub_read")
        ? await db.query<{ v: unknown }>("select public.studyhub_read($1) v", [
            payload.p_owner,
          ])
        : await db.query<{ v: unknown }>(
            "select public.studyhub_save($1,$2,$3) v",
            [
              payload.p_owner,
              payload.p_expected,
              JSON.stringify(payload.p_data),
            ],
          );
      return Response.json(result.rows[0].v);
    }
    if (input.pathname.endsWith("studyhub_read"))
      return Response.json({ revision: 0, data: null });
    return Response.json({ revision: payload.p_expected === 0 ? 1 : null });
  });
  vi.stubGlobal("fetch", backend);
  const env: Env = {
    SUPABASE_URL: "https://auth.invalid",
    SUPABASE_SERVICE_ROLE_KEY: "private-server-key",
    APP_ORIGIN: origin,
    ALLOWED_USER_ID: owner,
    BUCKET: {
      async get(key) {
        const b = store.get(key);
        return b ? { body: b.stream(), size: b.size } : null;
      },
      async head(key) {
        return store.get(key) ?? null;
      },
      async put(key, body, options) {
        if (options.onlyIf.get("If-None-Match") !== "*")
          throw Error("Unsafe put");
        if (store.has(key)) return null;
        const blob = await new Response(body).blob();
        if (options.sha256) {
          const digest = Array.from(
            new Uint8Array(
              await crypto.subtle.digest("SHA-256", await blob.arrayBuffer()),
            ),
            (n) => n.toString(16).padStart(2, "0"),
          ).join("");
          if (options.sha256 !== digest) throw Error("Checksum failed");
        }
        store.set(key, blob);
        return blob;
      },
      async list({ prefix, cursor }) {
        const rows = [...store]
          .filter(([k]) => k.startsWith(prefix))
          .map(([key, b]) => ({ key, size: b.size }));
        const offset = Number(cursor ?? 0);
        return {
          objects: rows.slice(offset, offset + 1),
          cursor: String(offset + 1),
          truncated: rows.length > offset + 1,
        };
      },
      async delete(key) {
        store.delete(key);
      },
    },
  };
  const send = (
    method: string,
    route = "/state",
    body?: string | Blob,
    headers: Record<string, string> = {},
  ) =>
    worker.fetch(
      new Request("https://worker.invalid" + route, {
        method,
        body,
        headers: {
          ...(method === "OPTIONS" ? {} : { Authorization: "Bearer valid" }),
          Origin: origin,
          ...headers,
        },
      }),
      env,
    );
  return { store, send, backend, bucket: env.BUCKET };
}
test("CORS chính xác, xác thực máy chủ và chỉ chủ sở hữu", async () => {
  const { send, backend } = fixture();
  for (const route of ["/state", "/files/" + "a".repeat(64)]) {
    const preflight = await send("OPTIONS", route, undefined, {
      "Access-Control-Request-Method": "PUT",
      "Access-Control-Request-Headers": "authorization,content-type",
    });
    expect(preflight.status).toBe(204);
    expect(preflight.headers.get("Access-Control-Allow-Origin")).toBe(origin);
    const allowed = (name: string) =>
      preflight.headers
        .get("Access-Control-Allow-" + name)
        ?.toLowerCase()
        .split(",")
        .map((part) => part.trim());
    expect(allowed("Headers")).toEqual(
      expect.arrayContaining(["authorization", "content-type"]),
    );
    expect(allowed("Methods")).toEqual(expect.arrayContaining(["get", "put"]));
    expect(allowed("Methods")).not.toContain("delete");
  }
  const wrong = await send("GET", "/state", undefined, {
    Origin: origin + ".invalid",
  });
  expect(wrong.status).toBe(403);
  expect(wrong.headers.has("Access-Control-Allow-Origin")).toBe(false);
  expect(backend).not.toHaveBeenCalled();
  expect(
    (await send("GET", "/state", undefined, { Authorization: "Bearer bad" }))
      .status,
  ).toBe(401);
  expect(
    (await send("GET", path, undefined, { Authorization: "Bearer other" }))
      .status,
  ).toBe(403);
  const state = await send("GET");
  expect(await state.json()).toEqual({ revision: 0, data: null });
  for (const [, init] of backend.mock.calls) {
    expect(init.redirect).toBe("manual");
  }
  expect(state.headers.get("Access-Control-Allow-Origin")).toBe(origin);
  expect(state.headers.get("Cache-Control")).toContain("no-store");
});
test("thu hồi Owner trong DB chặn ngay cả phiên hợp lệ trước khi chạm R2", async () => {
  const { send, bucket, backend } = fixture();
  expect((await send("PUT", path, "abc")).status).toBe(200);
  const get = vi.spyOn(bucket, "get");
  const put = vi.spyOn(bucket, "put");
  const head = vi.spyOn(bucket, "head");
  for (const route of [path, "/state"]) {
    for (const method of ["GET", "PUT"]) {
      for (const value of [false, "true", null]) {
        backend.mockClear();
        backend.mockResolvedValueOnce(Response.json({ id: owner }));
        backend.mockResolvedValueOnce(Response.json(value));
        const r = await send(
          method,
          route,
          method === "PUT" ? "abc" : undefined,
        );
        expect(r.status).toBe(403);
        expect(backend).toHaveBeenCalledTimes(2);
        expect(backend.mock.calls[1][0].pathname).toBe(
          "/rest/v1/rpc/studyhub_is_owner",
        );
      }
    }
  }
  expect(get).not.toHaveBeenCalled();
  expect(put).not.toHaveBeenCalled();
  expect(head).not.toHaveBeenCalled();
});
test("không theo chuyển hướng từ Auth hoặc RPC khi gửi thông tin xác thực", async () => {
  const { send, backend } = fixture();
  const redirect = () => Response.redirect("https://other.invalid/", 307);
  backend.mockResolvedValueOnce(redirect());
  expect((await send("GET")).status).toBe(401);
  expect(backend).toHaveBeenCalledTimes(1);
  backend.mockResolvedValueOnce(Response.json({ id: owner }));
  backend.mockResolvedValueOnce(redirect());
  expect((await send("GET")).status).toBe(502);
  expect(backend).toHaveBeenCalledTimes(3);
  backend.mockResolvedValueOnce(Response.json({ id: owner }));
  backend.mockResolvedValueOnce(Response.json(true));
  backend.mockResolvedValueOnce(redirect());
  expect((await send("GET")).status).toBe(502);
  expect(backend).toHaveBeenCalledTimes(6);
  for (const [, init] of backend.mock.calls)
    expect(init.redirect).toBe("manual");
});
test("xung đột phiên bản và lỗi máy chủ không tiết lộ khóa", async () => {
  const { send, backend } = fixture();
  const save = (expected: number, data: unknown = blank) =>
    send("PUT", "/state", JSON.stringify({ expected, data }));
  expect((await save(0, {})).status).toBe(400);
  expect((await save(-1)).status).toBe(400);
  expect(await (await save(0)).json()).toEqual({ revision: 1 });
  expect((await save(7)).status).toBe(409);
  backend.mockRejectedValueOnce(Error("private-server-key"));
  const failed = await send("GET");
  expect(failed.status).toBe(502);
  expect(await failed.text()).not.toContain("private-server-key");
});
test("đọc đúng kho, kiểm tra SHA-256, không ghi đè và giới hạn kích thước", async () => {
  const { send, store } = fixture();
  store.set("outsider/" + hash, new Blob(["abc"]));
  expect((await send("GET", path)).status).toBe(404);
  expect((await send("PUT", path, "xyz")).status).toBe(422);
  expect(
    (
      await send("PUT", path, "abc", {
        "Content-Length": String(fileLimit + 1),
      })
    ).status,
  ).toBe(413);
  expect((await send("PUT", path, "abc")).ok).toBe(true);
  const first = store.get(owner + "/" + hash);
  expect((await send("PUT", path, "abc")).ok).toBe(true);
  expect(store.get(owner + "/" + hash)).toBe(first);
  expect(await (await send("GET", path)).text()).toBe("abc");
});
test("giữ khóa khi tải đồng thời, đếm cả tệp mồ côi qua nhiều trang", async () => {
  const { send, store } = fixture();
  const lock = owner + "/.upload-lock";
  store.set(lock, new Blob());
  expect((await send("PUT", path, "abc")).status).toBe(423);
  expect(store.has(lock)).toBe(true);
  store.delete(lock);
  store.set(owner + "/orphan", new Blob(["1234"]));
  store.set(owner + "/more", { size: bucketLimit - 4 } as Blob);
  expect((await send("PUT", path, "abc")).status).toBe(413);
  expect(store.has(lock)).toBe(false);
  expect(store.has(owner + "/" + hash)).toBe(false);
});
test("stream a full 64 MiB file, reach 256 MiB, and reject one byte more", async () => {
  const { store, send } = fixture();
  const bytes = new Uint8Array(fileLimit);
  const digest = Array.from(
    new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
    (n) => n.toString(16).padStart(2, "0"),
  ).join("");
  const route = "/files/" + digest;
  const headers = { "Content-Length": String(fileLimit) };
  store.set(owner + "/previous", { size: bucketLimit - fileLimit } as Blob);
  const file = new Blob([bytes]);
  expect((await send("PUT", route, file, headers)).ok).toBe(true);
  expect(store.get(owner + "/" + digest)?.size).toBe(fileLimit);
  expect((await send("PUT", route, file, headers)).ok).toBe(true);
  const oneByte =
    "/files/ca978112ca1bbdcafac231b39a23dc4da786eff8147c4e72b9807785afee48bb";
  expect((await send("PUT", oneByte, "a")).status).toBe(413);
  expect(store.size).toBe(2);
  expect((await send("GET", route)).headers.get("Content-Length")).toBe(
    String(fileLimit),
  );
}, 30000);

function withDocument() {
  return {
    ...blank,
    courses: [
      {
        id: "c",
        code: "IT004",
        name: "CSDL",
        term: "HK1",
        archived: false,
        chapters: [{ id: "1", name: "SQL" }],
      },
    ],
    docs: [
      {
        id: "f",
        course: "c",
        title: "SQL",
        source: "Mẫu",
        lesson: "",
        rights: "Cá nhân",
        type: "PDF",
        name: "a.pdf",
        url: "",
        size: 3,
        hash,
        page: 1,
        start: 0,
        end: 0,
        resume: 0,
        memo: "",
      },
    ],
  };
}
test("không chốt metadata nếu thiếu tệp hoặc kích thước lệch", async () => {
  const { send, store } = fixture();
  const data = withDocument();
  const save = () =>
    send("PUT", "/state", JSON.stringify({ expected: 0, data }));
  expect((await save()).status).toBe(422);
  store.set(owner + "/" + hash, new Blob(["a"]));
  expect((await save()).status).toBe(422);
  store.set(owner + "/" + hash, new Blob(["abc"]));
  expect((await save()).status).toBe(200);
});

test("khóa tải thật sự chặn yêu cầu đang chồng lấn và mở lại sau lỗi", async () => {
  const { bucket, send, store } = fixture();
  let nested = 0;
  const head = bucket.head;
  vi.spyOn(bucket, "head").mockImplementationOnce(async (key) => {
    nested = (await send("PUT", path, "abc")).status;
    expect(store.has(owner + "/.upload-lock")).toBe(true);
    return head(key);
  });
  expect((await send("PUT", path, "abc")).ok).toBe(true);
  expect(nested).toBe(423);
  vi.spyOn(bucket, "head").mockRejectedValueOnce(Error("storage unavailable"));
  expect((await send("PUT", path, "abc")).status).toBe(502);
  expect(store.has(owner + "/.upload-lock")).toBe(false);
  expect((await send("PUT", path, "abc")).ok).toBe(true);
});

test("Worker và PostgreSQL khôi phục tài liệu, chặn tài khoản khác và hai lần ghi cùng phiên bản", async () => {
  const db = new PGlite();
  try {
    await db.exec(`create role anon; create role authenticated; create role service_role;
 create schema auth; create table auth.users(id uuid primary key);
 insert into auth.users values ('${owner}');`);
    await db.exec(migration);
    await db.exec("set role service_role");
    const { send, backend, store } = fixture(db);
    const doc = withDocument();
    const save = (expected: number, data: unknown) =>
      send("PUT", "/state", JSON.stringify({ expected, data }));
    expect((await send("PUT", path, "abc")).ok).toBe(true);
    expect((await save(0, doc)).ok).toBe(true);
    const snapshot = await (await send("GET")).json();
    expect(snapshot).toEqual({ revision: 1, data: doc });
    backend.mockClear();
    for (const route of [path, "/state"]) {
      for (const method of ["GET", "PUT"]) {
        const r = await send(
          method,
          route,
          method === "GET" ? undefined : "abc",
          { Authorization: "Bearer other" },
        );
        expect(r.status).toBe(403);
        expect(r.headers.get("Cache-Control")).toContain("no-store");
      }
    }
    expect(
      backend.mock.calls.every(([url]) => url.pathname === "/auth/v1/user"),
    ).toBe(true);
    expect([...store.keys()]).toEqual([owner + "/" + hash]);
    const attempts = await Promise.all([save(1, blank), save(1, doc)]);
    expect(attempts.map((r) => r.status).sort()).toEqual([200, 409]);
    expect(await (await send("GET")).json()).toEqual({
      revision: 2,
      data: attempts[0].ok ? blank : doc,
    });
    expect((await save(2, snapshot.data)).ok).toBe(true);
    expect(await (await send("GET")).json()).toEqual({
      revision: 3,
      data: doc,
    });
    expect(await (await send("GET", path)).text()).toBe("abc");
  } finally {
    await db.close();
  }
}, 60000);
