import { test, expect, vi, afterEach } from "vitest";
import { createCloudClient } from "./cloudClient";
import { local, prepare } from "./files";
import { blank } from "./study";
import { withSamples } from "./samples";
import type { Resource } from "./resources";

const auth = vi.hoisted(() => ({
  signInWithPassword: vi.fn(async () => ({
    data: {
      session: { access_token: "fake" },
      user: {
        user_metadata: { full_name: " Nguyễn An " },
        id: "test",
        email: "test@example.invalid",
      },
    },
  })),
  signOut: vi.fn(async () => ({ error: null })),
  getSession: vi.fn(async () => ({
    data: { session: { access_token: "fake" } },
  })),
}));
vi.mock("@supabase/supabase-js", () => ({
  createClient: vi.fn(() => ({ auth })),
}));
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

async function fixture() {
  const fetch = vi.fn<typeof globalThis.fetch>();
  vi.stubGlobal("fetch", fetch);
  const client = createCloudClient(
    "https://auth.example.invalid",
    "sb_publishable_mock",
    "https://api.example.invalid/",
  );
  expect((await client.signIn("test@example.invalid", "mock")).fullName).toBe(
    "Nguyễn An",
  );
  const data = withSamples(blank);
  const blob = new Blob(["%PDF-example"]);
  const { hash, size } = await prepare(blob, "source.pdf");
  const doc: Resource = {
    id: "a",
    title: "Đề",
    course: data.courses[0].id,
    source: "Tự soạn",
    rights: "Cá nhân",
    lesson: "",
    name: "source.pdf",
    type: "PDF",
    url: "",
    hash,
    size,
    page: 1,
    start: 0,
    end: 0,
    resume: 0,
    memo: "",
  };
  data.docs = [doc, { ...doc, id: "b" }];
  const read = vi.spyOn(local, "read").mockResolvedValue(blob);
  return { client, fetch, data, hash, blob, read };
}
test("kiểm tra phiên bản trước khi đọc tệp và gửi bản thay đổi", async () => {
  const { client, fetch, data, read } = await fixture();
  fetch.mockResolvedValueOnce(Response.json({ revision: 2, data }));
  await expect(client.push(data, 1)).rejects.toThrow("thay đổi");
  expect(fetch).toHaveBeenCalledTimes(1);
  expect(read).not.toHaveBeenCalled();
});
test("gửi một bản cho hai tham chiếu rồi mới chốt phiên bản", async () => {
  const { client, fetch, data, hash } = await fixture();
  fetch
    .mockResolvedValueOnce(Response.json({ revision: 0, data: null }))
    .mockResolvedValueOnce(new Response())
    .mockResolvedValueOnce(Response.json({ revision: 1 }));
  expect(await client.push(data, 0)).toBe(1);
  expect(fetch.mock.calls.map(([url, opt]) => [url, opt?.method])).toEqual([
    ["https://api.example.invalid/state", "GET"],
    ["https://api.example.invalid/files/" + hash, "PUT"],
    ["https://api.example.invalid/state", "PUT"],
  ]);
  expect(JSON.parse(String(fetch.mock.calls[2][1]?.body))).toEqual({
    expected: 0,
    data,
  });
  for (const [, opts] of fetch.mock.calls)
    expect(new Headers(opts?.headers).get("Authorization")).toBe("Bearer fake");
});
test("tệp đã tồn tại không được tải lại và xung đột chốt được báo rõ", async () => {
  const { client, fetch, data } = await fixture();
  fetch
    .mockResolvedValueOnce(Response.json({ revision: 1, data }))
    .mockResolvedValueOnce(new Response(null, { status: 409 }));
  await expect(client.push(data, 1)).rejects.toThrow("thay đổi");
  expect(fetch.mock.calls[1][0]).toBe("https://api.example.invalid/state");
});
test("chặn dữ liệu lỗi và tệp sai dấu kiểm ở cả hai chiều", async () => {
  const { client, fetch, data, read } = await fixture();
  const bad = new Blob(["%PDF-xxxxxxx"]);
  read.mockResolvedValueOnce(bad);
  fetch.mockResolvedValueOnce(Response.json({ revision: 0, data: null }));
  await expect(client.push(data, 0)).rejects.toThrow("dấu kiểm");
  expect(fetch).toHaveBeenCalledTimes(1);
  fetch
    .mockResolvedValueOnce(Response.json({ revision: 2, data }))
    .mockResolvedValueOnce(new Response(bad));
  await expect(client.pull(2)).rejects.toThrow("dấu kiểm");
  fetch.mockResolvedValueOnce(Response.json({ revision: 3, data: {} }));
  await expect(client.get()).rejects.toThrow("không hợp lệ");
});
test("khôi phục một tệp duy nhất, không ghi tự động và đăng xuất cục bộ", async () => {
  const { client, fetch, data, blob, hash } = await fixture();
  fetch
    .mockResolvedValueOnce(Response.json({ revision: 2, data }))
    .mockResolvedValueOnce(new Response(blob));
  const result = await client.pull(2);
  expect(result.files.map((f) => f.hash)).toEqual([hash]);
  expect(result.data).toEqual(data);
  expect(client.token()).toBe("fake");
  await client.logout();
  expect(() => client.token()).toThrow("đăng nhập lại");
  expect(auth.signOut).toHaveBeenCalledWith({ scope: "local" });
  await expect(client.get()).rejects.toThrow("đăng nhập lại");
  expect(fetch).toHaveBeenCalledTimes(2);
});

test("đổi mã Google lấy phiên và đọc tên từ metadata", async () => {
  const exchangeCodeForSession = vi.fn(async () => ({
    data: {
      session: {
        access_token: "test-access",
        user: {
          id: "qa",
          email: "qa@example.invalid",
          user_metadata: { name: "An" },
        },
      },
    },
    error: null,
  }));
  Object.assign(auth, { exchangeCodeForSession });
  try {
    const client = createCloudClient(
      "https://auth.example.invalid",
      "sb_publishable_mock",
      "https://api.example.invalid",
    );
    expect(await client.resume("qa-code")).toMatchObject({
      id: "qa",
      fullName: "An",
      email: "qa@example.invalid",
    });
    expect(exchangeCodeForSession).toHaveBeenCalledWith("qa-code");
    expect(client.token()).toBe("test-access");
  } finally {
    Reflect.deleteProperty(auth, "exchangeCodeForSession");
  }
});

test("mã sai, mã khác người dùng và mã dùng lại đều bị chặn trước updateUser", async () => {
  const updateUser = vi
    .fn()
    .mockResolvedValue({ data: { user: { id: "test" } }, error: null });
  const signInWithOtp = vi
    .fn()
    .mockResolvedValueOnce({ error: new Error("rate limit") })
    .mockResolvedValue({ error: null });
  const proof = (id: string) => ({
    data: {
      user: { id },
      session: {
        user: { id, email: "test@example.invalid" },
        access_token: "fake",
        refresh_token: "refresh",
      },
    },
    error: null,
  });
  const verifyOtp = vi
    .fn()
    .mockResolvedValueOnce({
      data: { session: null },
      error: new Error("bad code"),
    })
    .mockResolvedValueOnce(proof("other"))
    .mockResolvedValue(proof("test"));
  const setSession = vi.fn().mockResolvedValue(proof("test"));
  const extra = { updateUser, signInWithOtp, verifyOtp, setSession };
  Object.assign(auth, extra);
  try {
    const client = createCloudClient(
      "https://auth.example.invalid",
      "sb_publishable_mock",
      "https://api.example.invalid",
    );
    await client.signIn("test@example.invalid", "mock");
    await expect(client.sendCode()).rejects.toThrow("rate limit");
    await client.sendCode();
    expect(signInWithOtp).toHaveBeenCalledWith({
      email: "test@example.invalid",
      options: { shouldCreateUser: false },
    });
    await expect(client.password("example-only", "abv")).rejects.toThrow();
    expect(verifyOtp).not.toHaveBeenCalled();
    for (const token of ["123456", "22222222"])
      await expect(client.password("example-only", token)).rejects.toThrow();
    expect(updateUser).not.toHaveBeenCalled();
    updateUser.mockResolvedValueOnce({
      error: new Error("incorrect password"),
    });
    await expect(
      client.password("example-only", "123456", "old-mock"),
    ).rejects.toThrow("incorrect password");
    await client.sendCode();
    await client.password("example-only", "01234567", "current");
    expect(updateUser).toHaveBeenLastCalledWith({
      password: "example-only",
      current_password: "current",
    });
    await expect(client.password("example-only", "01234567")).rejects.toThrow();
    expect(updateUser).toHaveBeenCalledTimes(2);
    await client.rename(" An ");
    expect(updateUser).toHaveBeenLastCalledWith({
      data: { study_name: "An", full_name: "An" },
    });
  } finally {
    for (const key of Object.keys(extra)) Reflect.deleteProperty(auth, key);
  }
});
