import { test, expect, vi } from "vitest";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { previewPackage } from "../src/agentPackage";
import { desktopStore } from "../src/desktopStore";
import { blank } from "../src/study";
import { invoke } from "@tauri-apps/api/core";
vi.mock("@tauri-apps/api/core", () => ({ invoke: vi.fn() }));

const lessonPath = process.env.UIT_QA_LESSON;
test.each([
  {
    name: "two flashcards",
    path: "tests/fixtures/instant19.uitagent",
    cards: 2,
  },
  ...(lessonPath ? [{ name: "lesson only", path: lessonPath, cards: 0 }] : []),
])(
  "chat import ($name) stages its source before publishing a single logged desktop revision",
  async ({ path, cards }) => {
    const original = {
      ...structuredClone(blank),
      courses: [
        {
          id: "a",
          name: "IT004 QA",
          code: "IT004",
          term: "HK1",
          chapters: [],
          archived: false,
        },
      ],
    };
    const file = (name: string) =>
      new File([readFileSync("tests/fixtures/" + name)], name);
    const { plan } = await previewPackage(
      original,
      new File([readFileSync(path)], "instant19.uitagent"),
      [file("instant19.txt")],
    );
    expect(plan.data.notes).toHaveLength(1);
    expect(plan.data.notes[0].cards).toHaveLength(cards);
    const bridge = vi.mocked(invoke).mockReset();
    expect(bridge).not.toHaveBeenCalled();
    bridge.mockResolvedValueOnce(undefined).mockResolvedValueOnce(2);
    await desktopStore.write(
      plan.data,
      1,
      plan.files,
      "Gói .uitagent · IT004 · " + plan.summary.join(" / "),
    );
    expect(bridge.mock.calls.map(([cmd]) => cmd)).toEqual([
      "vault_stage",
      "vault_save",
    ]);
    const [[, stage], [, save]] = bridge.mock.calls;
    expect(save).toMatchObject({
      revision: 1,
      audit: expect.stringContaining("instant19.txt"),
    });
    expect(stage).toMatchObject({ hash: plan.data.docs[0].hash, offset: 0 });
    if (process.env.UIT_NATIVE_IMPORT_TEST === "1") {
      const output = execFileSync(
        "cargo",
        [
          "test",
          "--locked",
          "--offline",
          "--manifest-path",
          "src-tauri/Cargo.toml",
          "chat_import::chat_import_undo",
          "--",
          "--exact",
          "--ignored",
          "--nocapture",
        ],
        {
          encoding: "utf8",
          env: {
            ...process.env,
            UIT_QA_CHAT_COMMANDS: JSON.stringify({
              original,
              stage,
              save,
              cards,
            }),
          },
        },
      );
      expect(output).toContain(
        "Verified chat import, reopen, undo and stale refusal",
      );
    }
  },
  240000,
);
