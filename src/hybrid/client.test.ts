import { afterEach, expect, it, vi } from "vitest";
import { desktopLogin, remoteFor } from "./client";
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});
it("refreshes the in-memory Desktop session before transfer and stops after logout", async () => {
  vi.stubEnv("MODE", "desktop");
  const now = Date.now();
  const clock = vi.spyOn(Date, "now").mockReturnValue(now);
  const sent: string[] = [];
  let refreshes = 0;
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: string, init: RequestInit) => {
      const url = String(input);
      if (url.endsWith("/hybrid/config"))
        return Response.json({
          url: "https://abcdefghijklmnopqrst.supabase.co",
          key: "sb_publishable_" + "a".repeat(32),
        });
      if (url.includes("/auth/v1/token")) {
        const refresh = url.includes("refresh_token");
        if (refresh) refreshes++;
        return Response.json({
          user: { id: "owner", email: "qa@example.org" },
          expires_in: 3600,
          access_token: refresh ? "renewed" : "initial",
          refresh_token: "qa-refresh",
          token_type: "bearer",
        });
      }
      if (url.includes("/auth/v1/logout")) return Response.json({});
      if (url.includes("/hybrid/objects/")) {
        sent.push(new Headers(init.headers).get("authorization")!);
        return new Response("fixture");
      }
      throw Error("unexpected request");
    }),
  );
  const { client } = await desktopLogin("qa@example.org", "fixture");
  const remote = remoteFor(client, "owner", "device", "https://example.org");
  const hash = "a".repeat(64);
  await remote.read(hash);
  clock.mockReturnValue(now + 3700000);
  await remote.read(hash);
  await client.logout();
  await expect(remote.read(hash)).rejects.toThrow();
  expect(refreshes).toBe(1);
  expect(sent).toEqual(["Bearer initial", "Bearer renewed"]);
});
