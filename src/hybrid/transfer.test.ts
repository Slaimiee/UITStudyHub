import { afterEach, expect, it, vi } from "vitest";
import { remoteFor } from "./client";
import { readPairs } from "./sync";

const hash = "a".repeat(64);
function setup() {
  vi.useFakeTimers();
  const fetch = vi.fn();
  vi.stubGlobal("fetch", fetch);
  const token = vi.fn().mockReturnValue("test");
  const remote = remoteFor({ token }, "owner", "device", "https://example.org");
  return { fetch, token, remote };
}
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it("replays the same encrypted PUT with a fresh session check", async () => {
  const { fetch, remote, token } = setup();
  fetch
    .mockRejectedValueOnce(new TypeError("offline"))
    .mockResolvedValueOnce(new Response());
  const body = new Blob(["sealed"]);
  const done = remote.write(hash, body);
  await vi.runAllTimersAsync();
  await done;
  expect(token).toHaveBeenCalledTimes(2);
  expect(fetch).toHaveBeenCalledTimes(2);
  for (const [url, init] of fetch.mock.calls) {
    expect(url).toBe("https://example.org/hybrid/objects/" + hash);
    expect(init.body).toBe(body);
    expect(init.method).toBe("PUT");
  }
});

it("recovers interrupted download bodies and temporary gateway failures", async () => {
  const { fetch, remote } = setup();
  fetch
    .mockResolvedValueOnce({
      ok: true,
      blob: async () => {
        throw new TypeError("lost");
      },
    })
    .mockResolvedValueOnce(new Response(null, { status: 502 }))
    .mockResolvedValueOnce(new Response("full"));
  const result = remote.read(hash);
  await vi.runAllTimersAsync();
  expect(await (await result).text()).toBe("full");
});

it("stops after three attempts", async () => {
  const { fetch, remote } = setup();
  fetch.mockRejectedValue(new DOMException("timeout", "TimeoutError"));
  const check = expect(remote.read(hash)).rejects.toThrow("timeout");
  await vi.runAllTimersAsync();
  await check;
  expect(fetch).toHaveBeenCalledTimes(3);
});

it.each([401, 403, 404, 409, 413, 422, 423, 429, 503])(
  "does not replay refusal or server delay %i",
  async (status) => {
    const { fetch, remote } = setup();
    fetch.mockResolvedValue(
      new Response(null, {
        status,
        headers: status === 503 ? { "Retry-After": "60" } : {},
      }),
    );
    await expect(remote.read(hash)).rejects.toThrow();
    expect(fetch).toHaveBeenCalledOnce();
  },
);

it("never retries a publish, logout or cancellation", async () => {
  const { fetch, remote, token } = setup();
  fetch.mockRejectedValueOnce(new TypeError("lost"));
  await expect(remote.publish(1, hash)).rejects.toThrow("lost");
  fetch.mockRejectedValueOnce(new DOMException("stop", "AbortError"));
  await expect(remote.read(hash)).rejects.toThrow("stop");
  token.mockRejectedValueOnce(new TypeError("signed out"));
  await expect(remote.read(hash)).rejects.toThrow("signed out");
  expect(fetch).toHaveBeenCalledTimes(2);
});

it("limits downloads to two, authenticates by position and keeps order", async () => {
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  const read = vi.fn(async (name: string, index: number) => {
    if (index === 0) await gate;
    return new Blob([name + index]);
  });
  const pending = readPairs(["a", "b", "c"], read);
  expect(read).toHaveBeenCalledTimes(2);
  release();
  expect(await (await pending).text()).toBe("a0b1c2");
});

it("drains the pair and stops before the next pair on invalid data", async () => {
  const read = vi.fn(async (name: string) => {
    if (name === "a") throw Error("corrupt");
    return new Blob();
  });
  await expect(readPairs(["a", "b", "c"], read)).rejects.toThrow("corrupt");
  expect(read).toHaveBeenCalledTimes(2);
});
