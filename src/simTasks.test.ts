import { describe, it, expect } from "vitest";
import { simulate, simTasks } from "./simTasks";

describe("IT003 and IT007", () => {
  it("keeps exercises independent and verifies samples", () => {
    const samples = ["it003", "it007"].flatMap(simTasks);
    expect(new Set(samples.map((t) => t.id)).size).toBe(6);
    expect(simTasks("it004")).toEqual([]);
    const [sort, tree, graph, cpu, memory, dead] = samples.map((t) =>
      simulate(t.mode, t.input),
    );
    expect(sort.at(-1)?.cells.join(" ")).toBe(samples[0].expected);
    expect(tree.at(-1)?.cells.join(" ")).toBe(samples[1].expected);
    expect(graph.flatMap((f) => f.focus).join(" ")).toBe(samples[2].expected);
    expect(cpu.at(-1)?.note).toContain("P1 = 0, P2 = 3, P3 = 5");
    expect(memory.at(-1)?.note).toContain("Tổng lỗi · 5");
    expect(dead.at(-1)?.focus).toEqual([1, 2, 3]);
  });
  it("supports repeated keys in sort, zero in tree and disconnected graphs", () => {
    expect(simulate("sort", "1 1 2")).toHaveLength(3);
    expect(simulate("tree", "3 0 1 5").at(-1)?.cells).toEqual([3, 0, 1, 5]);
    expect(simulate("graph", "1-2 2-1 3-4")).toHaveLength(2);
  });
  it("accounts for idle CPU, arrival ties and disjoint wait cycles", () => {
    expect(
      simulate("fcfs", "5:1 2:1 5:2")
        .at(-1)
        ?.timeline?.map((j) => j.id),
    ).toEqual([0, 2, 0, 1, 3]);
    expect(simulate("deadlock", "1-2 2-1 3-3 4-1").at(-1)?.focus).toEqual([
      1, 2, 3,
    ]);
    expect(simulate("memory", "1 2 3 1 4").at(-1)?.cells).toEqual([2, 3, 4]);
  });
  it.each([
    ["fcfs", "1:0"],
    ["tree", "0 0"],
    ["deadlock", "1-2 1-3"],
    ["sort", ""],
    ["memory", "100"],
    ["graph", "1--2"],
  ])("rejects malformed %s input", (mode, input) => {
    expect(() => simulate(mode, input)).toThrow();
  });
});
