import { expect, test } from "vitest";
import { resolveSyncEndpoint } from "./syncEndpoint";

test("Render always uses its dedicated Worker", () => {
  for (const configured of [undefined, "https://qa.example.invalid"])
    expect(
      resolveSyncEndpoint("https://uitstudyhub.onrender.com", configured),
    ).toBe("https://uitstudyhub-sync.mastergalaxy312.workers.dev");
});

test("other deployments need an explicit HTTPS endpoint", () => {
  const origin = "http://localhost:5173";
  for (const value of [undefined, "http://qa.invalid", "https://qa.invalid/x"])
    expect(resolveSyncEndpoint(origin, value)).toBe("");
  expect(resolveSyncEndpoint(origin, "https://qa.invalid")).toBe(
    "https://qa.invalid",
  );
});
