// Windows QA. Build dist-desktop first. Install playwright-core and
// @ffmpeg-installer/win32-x64 in %TEMP%/uitstudy-media-qa21 or set QA_DEPS.
// Chromium runs offline with a synthetic Tauri vault. No real Desktop data.
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { execFileSync } from "node:child_process";
import { join, resolve, sep } from "node:path";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
const req = createRequire(
  join(
    process.env.QA_DEPS || join(tmpdir(), "uitstudy-media-qa21"),
    "package.json",
  ),
);
const video = execFileSync(
  req.resolve("@ffmpeg-installer/win32-x64/ffmpeg.exe"),
  [
    "-loglevel",
    "error",
    "-f",
    "lavfi",
    "-i",
    "color=c=blue:s=160x120:d=5",
    "-c:v",
    "libx264",
    "-pix_fmt",
    "yuv420p",
    "-f",
    "mp4",
    "-movflags",
    "frag_keyframe+empty_moov",
    "pipe:1",
  ],
  { windowsHide: true },
);
const browser = await req("playwright-core").chromium.launch({
  channel: "chrome",
  headless: true,
});
const page = await browser.newPage({ serviceWorkers: "block" });
page.setDefaultTimeout(4000);
const errors = [];
page.on("pageerror", (error) => errors.push(error.message));
page.on("console", (msg) => {
  if (msg.type() === "error") errors.push(msg.text());
});
const button = (name) =>
  page.getByRole("button", { name, exact: true }).first();
const click = (name) => button(name).click();
try {
  await page.setContent("<h1>QA21</h1>");
  const files = new Map();
  const docs = [await page.pdf(), video].map((bytes, i) => {
    const hash = createHash("sha256").update(bytes).digest("hex");
    files.set(hash, bytes);
    const name = i ? "QA.mp4" : "QA.pdf";
    return {
      id: i ? "video" : "pdf",
      name,
      hash,
      size: bytes.length,
      type: i ? "Video" : "PDF",
      title: name,
      course: "qa",
      lesson: "",
      url: "",
      source: "QA",
      rights: "Cá nhân",
      page: 1,
      start: 0,
      end: 0,
      resume: 0,
      memo: "",
    };
  });
  let vault = "A";
  const row = {
    revision: 1,
    data: {
      version: 5,
      courses: [
        {
          id: "qa",
          code: "IT007",
          name: "Hệ điều hành",
          term: "HK1",
          archived: false,
          chapters: [{ id: "chapter", name: "CPU" }],
        },
      ],
      docs,
      questions: [],
      exams: [],
      tasks: [],
      runs: [],
      readLessons: [],
      notes: [],
      current: null,
    },
  };
  await page.exposeFunction("qaInvoke", (cmd, args) => {
    switch (cmd) {
      case "vault_path":
        return "D:/qa/" + vault;
      case "vault_load":
        return row;
      case "vault_list":
        return docs.map(({ hash, size }) => ({ hash, size }));
      case "vault_save":
        row.data = args.data;
        return ++row.revision;
      case "vault_read":
        return [
          ...files.get(args.hash).subarray(args.start, args.end ?? undefined),
        ];
      case "plugin:event|listen":
        return 1;
      case "agent_log":
      case "agent_profiles":
        return [];
      default:
        console.log("Unhandled IPC", cmd);
        return null;
    }
  });
  await page.addInitScript(() => {
    window.__TAURI_INTERNALS__ = {
      metadata: {
        currentWindow: { label: "main" },
        currentWebview: { label: "main" },
      },
      transformCallback: () => 1,
      invoke: async (cmd, args) => {
        const result = await window.qaInvoke(cmd, args);
        return cmd === "vault_read" ? new Uint8Array(result).buffer : result;
      },
    };
  });
  const base = resolve("dist-desktop");
  await page.route("**/*", (route) => {
    const url = new URL(route.request().url());
    const path = resolve(
      base,
      "." + (url.pathname === "/" ? "/index.html" : url.pathname),
    );
    return url.origin === "http://tauri.localhost" &&
      path.startsWith(base + sep)
      ? route.fulfill({ path })
      : route.abort();
  });
  await page.goto("http://tauri.localhost/");
  async function layout() {
    await click("Tùy chỉnh bố cục");
    return page.getByLabel("Màu chủ đạo");
  }
  const initial = await (await layout()).inputValue();
  await page.getByLabel("Màu chủ đạo").selectOption("jade");
  await click("Lưu");
  for (const target of ["A", "B", "A"]) {
    vault = target;
    await page.reload();
    assert.equal(
      await (await layout()).inputValue(),
      target === "A" ? "jade" : initial,
    );
    await click("Hủy");
  }
  await page.setViewportSize({ width: 375, height: 800 });
  await layout();
  assert.ok(
    await page
      .locator("dialog[open]")
      .evaluate((d) => d.scrollWidth <= d.clientWidth + 1),
  );
  await click("Khôi phục mặc định");
  await click("Lưu");
  await page.reload();
  assert.equal(await (await layout()).inputValue(), initial);
  await click("Hủy");
  console.log("PASS layout persistence, isolation, compact dialog and reset");
  await page.setViewportSize({ width: 1280, height: 800 });
  await click("Tiện ích");
  const title = "IT007 · Lập lịch CPU";
  await page
    .locator(".ext-row")
    .filter({ hasText: title })
    .getByText("Xem và cài")
    .click();
  for (const box of await page.locator("dialog[open] .ext-check input").all())
    await box.check();
  await click("Cài tiện ích");
  await page
    .locator("dialog[open]")
    .getByText("Đang bật", { exact: true })
    .first()
    .waitFor();
  await page.keyboard.press("Escape");
  await click("Mở " + title);
  for (const kind of ["pdf", "video"]) {
    await page.locator("select[name=" + kind + "]").selectOption(kind);
    await click(kind === "pdf" ? "Mở PDF" : "Mở Video");
    if (kind === "pdf") {
      await page.waitForFunction(
        () => document.querySelector("canvas")?.width > 300,
      );
      await page.reload();
      await click("Mở " + title);
    } else {
      await page.locator("video").evaluate((v) => {
        v.muted = true;
        return v.play();
      });
      await page.waitForFunction(
        () => document.querySelector("video")?.currentTime > 0.3,
      );
    }
    console.log("PASS IT007 " + kind);
  }
  assert.deepEqual(errors, []);
} catch (e) {
  console.error(errors, (await page.locator("body").innerText()).slice(-580));
  throw e;
} finally {
  await browser.close();
}
