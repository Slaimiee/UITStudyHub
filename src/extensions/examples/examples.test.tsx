import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { compilePackage, type ExtensionProps } from "../sdk";
import { examples, renderers } from "./index";
import { LearningBlocks, learningSchema } from "./LearningBlocks";
import {
  alerts,
  answerMatches,
  eventList,
  eventSchema,
  overlaps,
  simulate,
  sortEvents,
  weekDays,
  workloadSchema,
  type StudyEvent,
} from "./models";
import { baseline } from "./RoundRobin";

const empty: ExtensionProps = {
  config: {},
  settings: {},
  assets: {},
  compact: false,
  documents: [],
  courses: [],
  value: null,
  onChange: () => {},
};
const names = ["weekly-planner", "round-robin", "learning-blocks"];
describe("SDK samples", () => {
  it("compiles the same JSON the learner can import in both views", () => {
    expect(examples.map((e) => e.view.type)).toEqual(names);
    for (const source of examples) {
      const pkg = compilePackage(JSON.parse(JSON.stringify(source)), renderers);
      expect(pkg.manifest.permissions).toEqual(
        expect.arrayContaining(["storage", "sidebar", "dashboard"]),
      );
      const View = renderers[pkg.view.type];
      for (const compact of [false, true]) {
        const html = renderToStaticMarkup(
          <View {...empty} config={pkg.view.config} compact={compact} />,
        );
        expect(html).not.toContain('role="alert"');
        expect(html.length).toBeGreaterThan(90);
      }
    }
  });
  it("renders all 15 block kinds, hiding the solution before submission", () => {
    const config = examples[2].view.config;
    expect(
      new Set(learningSchema.parse(config).blocks.map((b) => b.content.type))
        .size,
    ).toBe(15);
    const markup = renderToStaticMarkup(
      <LearningBlocks {...empty} config={config} />,
    );
    expect(markup).toContain("Nộp bài");
    expect(markup).not.toContain("Đáp án đúng");
    expect(markup).not.toContain(
      "P1 chạy từ 0 đến 2, sau đó P2 chạy từ 2 đến 4.",
    );
    const done = renderToStaticMarkup(
      <LearningBlocks
        {...empty}
        config={config}
        value={{ exam: { answers: { 0: 2, 1: 0 }, submitted: true } }}
      />,
    );
    expect(done).toContain("Đúng 1/2");
    expect(done).toContain("P1 chạy từ 0 đến 2, sau đó P2 chạy từ 2 đến 4.");
  });
  it("distinguishes denied access from missing and available media", () => {
    const config = examples[2].view.config;
    const denied = renderToStaticMarkup(
      <LearningBlocks {...empty} config={config} openDocument={undefined} />,
    );
    expect(denied).toContain("chưa có quyền mở tài liệu");
    const allowed = { ...empty, config, openDocument: () => {} };
    const blank = renderToStaticMarkup(<LearningBlocks {...allowed} />);
    expect(blank).not.toContain("chưa có quyền");
    expect(blank).toContain("Chưa có PDF");
    expect(blank).toContain("Chưa có Video");
    const files = renderToStaticMarkup(
      <LearningBlocks
        {...allowed}
        documents={[
          { id: "1", course: "IT007", name: "OS.pdf", type: "PDF" },
          { id: "2", course: "IT007", name: "CPU.mp4", type: "Video" },
        ]}
      />,
    );
    expect(files).toContain("OS.pdf");
    expect(files).toContain("CPU.mp4");
    expect(files).not.toContain("Chưa có PDF");
  });
  it("rejects unknown blocks, invalid answer indices and duplicates", () => {
    const b = {
      id: "intro",
      title: "Bài",
      content: { type: "card", front: "A", back: "B" },
    };
    for (const blocks of [
      [b, b],
      [{ ...b, content: { type: "script" } }],
      [
        {
          ...b,
          content: {
            type: "quiz",
            question: {
              prompt: "A",
              answer: 2,
              options: ["Một", "Hai"],
              explanation: "X",
            },
          },
        },
      ],
    ]) {
      expect(learningSchema.safeParse({ blocks }).success).toBe(false);
    }
  });
  it("ignores raw HTML, links and third-party images in lesson text", () => {
    const config = {
      blocks: [
        {
          id: "intro",
          title: "A",
          content: {
            type: "markdown",
            text: "[foo](https://example.org) ![leak](https://example.org/pixel) <script>run()</script>",
          },
        },
      ],
    };
    const markup = renderToStaticMarkup(
      <LearningBlocks {...empty} config={config} />,
    );
    expect(markup).not.toMatch(/<script|href=|<img|example\.org/);
  });
});
describe("Weekly planner", () => {
  const event: StudyEvent = {
    id: "one",
    title: "Học",
    day: "2026-12-27",
    time: "09:00",
    end: "10:30",
    done: false,
    kind: "Lịch học",
    reminder: 15,
    course: "IT007",
  };
  const at = (t: string) => new Date(event.day + "T" + t).getTime();
  it("anchors weeks on Monday and handles leap years and year boundaries", () => {
    expect(weekDays(event.day)[0]).toBe("2026-12-21");
    expect(weekDays(event.day, 1)[6]).toBe("2027-01-03");
    expect(weekDays("2028-03-01")).toContain("2028-02-29");
  });
  it("checks time ranges and duplicate event IDs", () => {
    expect(eventSchema.safeParse({ ...event, day: "2026-02-29" }).success).toBe(
      false,
    );
    expect(eventSchema.safeParse({ ...event, time: "10:31" }).success).toBe(
      false,
    );
    expect(eventSchema.safeParse({ ...event, time: "24:00" }).success).toBe(
      false,
    );
    expect(eventList.safeParse([event, event]).success).toBe(false);
  });
  it("shows reminders from the configured minute and keeps overdue deadlines until done", () => {
    expect(alerts([event], at("08:44"))).toEqual([]);
    expect(alerts([event], at("08:45"))).toEqual([event]);
    expect(alerts([event], at("10:31"))).toEqual([]);
    const due: StudyEvent = { ...event, kind: "Hạn nộp", end: event.time };
    expect(
      alerts(
        [due, { ...due, done: true }, { ...due, reminder: null }],
        at("10:31"),
      ),
    ).toEqual([due]);
  });
  it("sorts without mutation and treats touching intervals as distinct", () => {
    const later = { ...event, id: "two", time: "10:30", end: "11:05" };
    const original = [later, event];
    expect(sortEvents(original)).toEqual([event, later]);
    expect(original[0]).toBe(later);
    expect(overlaps(event, later)).toBe(false);
    expect(overlaps(event, { ...later, time: "10:00" })).toBe(true);
    expect(overlaps(event, { ...later, time: "10:00", done: true })).toBe(
      false,
    );
  });
});
describe("IT007 Round Robin", () => {
  it("places arrivals at a boundary ahead of the interrupted process", () => {
    const s = simulate(baseline);
    expect(s.slices.map((p) => p.name)).toEqual([
      "P1",
      "P2",
      "P3",
      "P1",
      "P2",
      "P1",
    ]);
    expect(s.slices[0].queue).toEqual(["P2", "P3", "P1"]);
    expect(s.results.map((r) => r.waiting)).toEqual([4, 4, 2]);
    expect(s.results.map((r) => r.response)).toEqual([0, 1, 2]);
    expect(s.results.map((r) => r.completion)).toEqual([9, 8, 5]);
    expect(answerMatches("3,33", s.meanWaiting)).toBe(true);
    expect(answerMatches("3.4", s.meanWaiting)).toBe(false);
    expect(answerMatches("", 0)).toBe(false);
  });
  it("includes idle intervals and stable ties", () => {
    const s = simulate({
      quantum: 5,
      processes: [
        { name: "A", burst: 2, arrival: 1 },
        { name: "C", burst: 1, arrival: 7 },
        { name: "B", burst: 1, arrival: 7 },
      ],
    });
    expect(s.slices.map((p) => p.name)).toEqual([null, "A", null, "C", "B"]);
    expect(s.results.map((p) => p.waiting)).toEqual([0, 0, 1]);
  });
  it("preserves the requested CPU total for every supported quantum", () => {
    for (let quantum = 1; quantum <= 30; quantum++) {
      const job = {
        quantum,
        processes: Array.from({ length: 8 }, (_, i) => ({
          name: "P" + i,
          burst: 60 - i,
          arrival: i * 2,
        })),
      };
      const { slices, results } = simulate(job);
      expect(
        slices.every(
          (p, i) =>
            p.end > p.start &&
            p.start === (slices[i - 1]?.end ?? 0) &&
            (!p.name || p.end - p.start <= quantum),
        ),
      ).toBe(true);
      for (const p of job.processes)
        expect(
          slices
            .filter((s) => s.name === p.name)
            .reduce((n, s) => n + s.end - s.start, 0),
        ).toBe(p.burst);
      expect(
        results.every((p) => p.waiting >= p.response && p.response >= 0),
      ).toBe(true);
    }
  });
  it("rejects nonterminating and ambiguous input", () => {
    for (const q of [0, 0.5, Infinity, 31])
      expect(
        workloadSchema.safeParse({ ...baseline, quantum: q }).success,
      ).toBe(false);
    expect(() =>
      simulate({
        ...baseline,
        processes: [baseline.processes[0], baseline.processes[0]],
      }),
    ).toThrow();
  });
});

describe("Agent-authored packages", () => {
  it("imports personalized JSON through the SDK, then restores the two independent states only in this vault", async () => {
    const { createStore } = await import("../store");
    const { readPackage, packageDigest } = await import("../sdk");
    const data = new Map<string, string>();
    const storage = {
      getItem: (k: string) => data.get(k) ?? null,
      setItem: (k: string, v: string) => {
        data.set(k, v);
      },
    };
    const store = createStore("user/first", renderers, storage);
    const events = [
      {
        id: "exam",
        title: "Thi IT007",
        day: "2027-01-04",
        time: "09:00",
        end: "10:30",
        kind: "Lịch thi",
        done: false,
        course: "IT007",
        reminder: 60,
      },
    ];
    const states = [events, { ...baseline, quantum: 4 }];
    for (const [i, sample] of examples.slice(0, 2).entries()) {
      const custom = structuredClone(sample);
      custom.manifest.id = "my-" + custom.manifest.id;
      custom.manifest.name += " riêng";
      custom.view.config = i ? { ...baseline, quantum: 3 } : { reminder: 60 };
      const file = new File([JSON.stringify(custom)], "extension.json");
      const pkg = compilePackage(await readPackage([file]), renderers);
      const digest = await packageDigest(pkg);
      store.commit({
        action: "install",
        source: "file",
        pkg,
        approved: pkg.manifest.permissions,
        digest,
      });
      store.commit({
        action: "save",
        id: pkg.manifest.id,
        value: states[i],
        digest,
      });
    }
    const restored = createStore("user/first", renderers, storage);
    expect(restored.state.entries.map((e) => e.value)).toEqual(states);
    expect(
      createStore("user/second", renderers, storage).state.entries,
    ).toHaveLength(0);
  });
});
