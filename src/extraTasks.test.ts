import { describe, it, expect } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ExtraLab from "./ExtraLab";
import { extraTasks, byteView, subnet, polynomial } from "./extraTasks";

describe("extended subject tools", () => {
  it.each(["it005", "it006", "wpf", "math", "language", "theory", "custom"])(
    "renders %s independently",
    (kind) => {
      const [task] = extraTasks(kind);
      expect(task.starter).toBeTruthy();
      expect(task.expected === "").toBe(["theory", "custom"].includes(kind));
      expect(renderToStaticMarkup(createElement(ExtraLab, { kind }))).toContain(
        "extraLab",
      );
      task.title = "mutated";
      expect(extraTasks(kind)[0].title).not.toBe(task.title);
    },
  );
  it("isolates unknown kinds", () => {
    expect(extraTasks("constructor")).toEqual([]);
    expect(
      renderToStaticMarkup(createElement(ExtraLab, { kind: "toString" })),
    ).toBe("");
  });
  it("covers CIDR boundaries without signed overflow", () => {
    expect(subnet("200.1.2.3/0")).toEqual({
      network: "0.0.0.0",
      mask: "0.0.0.0",
      last: "255.255.255.255",
      size: 4294967296,
    });
    expect(subnet("255.255.255.255/32")?.network).toBe("255.255.255.255");
    expect(subnet("1.2.3.5/31")?.network).toBe("1.2.3.4");
    const [task] = extraTasks("it005");
    expect(subnet(task.input)?.network).toBe(task.expected);
    for (const bad of [
      "256.1.2.3/23",
      "10/8",
      "10.0.0.0/33",
      "00.1.2.3/0",
      "10.1.2.3/-1",
    ])
      expect(subnet(bad)).toBeUndefined();
  });
  it("preserves signed byte values", () => {
    for (let n = -128; n < 128; n++) {
      const b = byteView(n);
      expect(b.signed).toBe(n);
      expect(b.bits).toHaveLength(8);
      expect(parseInt(b.bits, 2)).toBe(b.raw);
    }
    expect(byteView(-13).bits).toBe(extraTasks("it006")[0].expected);
  });
  it("parses only supported quadratic notation", () => {
    const f = polynomial("x^{2} - 2x - 3");
    expect(f?.(-1)).toBe(0);
    expect(f?.(3)).toBe(0);
    expect(polynomial("-x^2+x")?.(2)).toBe(-2);
    for (const bad of ["0x^2", "x^{3}", "alert(1)", "x^2+100", "x^2+"])
      expect(polynomial(bad)).toBeUndefined();
  });
});
