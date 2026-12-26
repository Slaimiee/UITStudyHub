import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import assert from "node:assert/strict";

const root = "dist-desktop";
const files = readdirSync(root, { recursive: true });
const html = readFileSync(join(root, "index.html"), "utf8");
const assets = [...html.matchAll(/(?:src|href)="([^"]+)"/g)];
assert(assets.length > 0, "Desktop entry has no assets");
for (const [, url] of assets) {
  assert(
    url.startsWith("/") && files.includes(join(url.slice(1))),
    "Desktop assets must be packaged locally",
  );
}
for (const file of files) {
  assert(
    !/(^|[\\/])(sw\.js|registerSW\.js|workbox-|manifest\.webmanifest)/.test(
      file,
    ),
    "Desktop must not ship the web service worker",
  );
  if (!file.endsWith(".js")) continue;
  const js = readFileSync(join(root, file), "utf8");
  assert(
    !/sb_(publishable|secret)_|https:\/\/[a-z0-9]{20}\.supabase\.co/i.test(js),
    "Unexpected Supabase deployment configuration in desktop bundle",
  );
}
console.log("Checked packaged desktop assets and deployment isolation.");
