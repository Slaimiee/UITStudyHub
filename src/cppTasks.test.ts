import { expect, it } from "vitest";
import { areaOf, cppTasks, traceLoop } from "./cppTasks";
it("matches both loop exercises and handles boundaries", () => {
  const [c, cpp] = cppTasks("it001");
  expect(traceLoop(+c.input).at(-1)?.sum.toString()).toBe(c.expected);
  expect(
    traceLoop(+cpp.input)
      .map((row) => row.sum)
      .join("\n"),
  ).toBe(cpp.expected);
  expect(traceLoop(0)).toEqual([]);
  expect(traceLoop(20).at(-1)).toEqual({ i: 20, before: 90, sum: 110 });
  for (const n of [-1, 1.5, 21, NaN])
    expect(() => traceLoop(n)).toThrow(RangeError);
});
it("dispatches area by shape and keeps the templates distinct", () => {
  const [shape] = cppTasks("it002");
  const [w, h] = shape.input.split(" ").map(Number);
  expect([areaOf("Square", w, h), areaOf("Rectangle", w, h)].join("\n")).toBe(
    shape.expected,
  );
  expect(areaOf("Square", 100, 1)).toBe(10000);
  expect(areaOf("Rectangle", 100, 1)).toBe(100);
  expect(cppTasks("it003")).toEqual([]);
  expect(cppTasks("it001").some((t) => t.id === shape.id)).toBe(false);
});
