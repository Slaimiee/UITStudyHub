import { readFileSync } from "node:fs";
import { parse } from "yaml";

type Rule = { path: string; name: string; value: string };

export function loadRenderHeaders() {
  const blueprint = parse(readFileSync("render.yaml", "utf8"));
  const service = blueprint.services.find(
    (s: { name: string }) => s.name === "uitstudyhub",
  );
  if (service?.runtime !== "static" || !Array.isArray(service.headers))
    throw Error("Thiếu cấu hình Render Static Site.");
  const rules: Rule[] = service.headers;
  for (const rule of rules) {
    if (!/^\/[^*]*\*?$/.test(rule.path) || !rule.name || !rule.value)
      throw Error("Quy tắc header chưa được hỗ trợ trong preview.");
  }
  return (url: string) => {
    const path = url.split("?")[0];
    return rules.filter((rule) =>
      rule.path.endsWith("*")
        ? path.startsWith(rule.path.slice(0, -1))
        : path === rule.path,
    );
  };
}
