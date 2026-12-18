import { expect, test } from "vitest";
import { loadRenderHeaders } from "../renderHeaders";

test("Render keeps the shell fresh and restricts scripts on all paths", () => {
  const headers = loadRenderHeaders();
  for (const path of ["/", "/index.html", "/registerSW.js", "/sw.js?v=1"]) {
    const rules = headers(path);
    expect(rules.find((r) => r.name === "Cache-Control")?.value).toBe(
      "no-store",
    );
    expect(
      rules.find((r) => r.name === "Content-Security-Policy")?.value,
    ).toContain("script-src 'self'");
  }
  expect(
    headers("/assets/test.js").find((r) => r.name === "Cache-Control")?.value,
  ).toContain("immutable");
  expect(
    headers("/assets-other/test.js").some((r) => r.name === "Cache-Control"),
  ).toBe(false);
});
