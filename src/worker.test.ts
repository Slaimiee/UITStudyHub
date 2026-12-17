import { afterEach, expect, test, vi } from "vitest";
import worker, { type Env } from "../cloud/worker";
import { blank } from "./study";
import { bucketLimit, fileLimit } from "./resources";

const owner = "owner",
  origin = "https://study.invalid";
const hash = "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad";
const path = "/files/" + hash;
afterEach(() => vi.unstubAllGlobals());

function fixture() {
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
    if (headers.get("authorization") !== "Bearer private-server-key")
      throw Error("auth");
    const payload = JSON.parse(String(init.body));
    if (payload.p_owner !== owner) throw Error("owner");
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
    body?: string,
    headers: Record<string, string> = {},
  ) =>
    worker.fetch(
      new Request("https://worker.invalid" + route, {
        method,
        body,
        headers: { Authorization: "Bearer valid", Origin: origin, ...headers },
      }),
      env,
    );
  return { store, send, backend };
}
test("CORS chính xác, xác thực máy chủ và chỉ chủ sở hữu", async () => {
  const { send, backend } = fixture();
  expect((await send("OPTIONS")).status).toBe(204);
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
  expect(state.headers.get("Access-Control-Allow-Origin")).toBe(origin);
  expect(state.headers.get("Cache-Control")).toContain("no-store");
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
test("không chốt metadata nếu thiếu tệp hoặc kích thước lệch", async () => {
  const { send, store } = fixture();
  const data = {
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
  const save = () =>
    send("PUT", "/state", JSON.stringify({ expected: 0, data }));
  expect((await save()).status).toBe(422);
  store.set(owner + "/" + hash, new Blob(["a"]));
  expect((await save()).status).toBe(422);
  store.set(owner + "/" + hash, new Blob(["abc"]));
  expect((await save()).status).toBe(200);
});
