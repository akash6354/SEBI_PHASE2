import { describe, expect, it } from "vitest";
import { eventsToSteps, pythonHarness } from "@/lib/trace/python";
import { firstDivergence } from "@/lib/trace/diverge";

describe("python trace processing", () => {
  it("turns before-line events into after-line states, with printed output per step", () => {
    const steps = eventsToSteps({
      out: "5\n",
      events: [["line", 1, {}, 0], ["line", 2, { x: "4" }, 0], ["line", 3, { x: "5" }, 0]],
      final: { x: "5" },
    });
    expect(steps).toEqual([{ line: 1, vars: { x: "4" } }, { line: 2, vars: { x: "5" } }, { line: 3, vars: { x: "5" }, out: "5\n" }]);
  });
  it("embeds the program as a Python string literal", () => {
    const h = pythonHarness('print("a\nb")', ["x"]);
    expect(h).toContain('_SRC = "print(\\"a\\nb\\")"');
  });
});

describe("first divergence", () => {
  const real = [{ line: 1, vars: { top: "0", s: "[4]" } }, { line: 2, vars: { top: "1", s: "[4, 7]" } }, { line: 3, vars: { top: "0", s: "[4]" } }];
  it("returns null when the traces match (ignoring whitespace and quotes)", () => {
    expect(firstDivergence(real, [{ line: 1, vars: { top: "0", s: "[4]" } }, { line: 2, vars: { top: "1", s: "[4,7]" } }, { line: 3, vars: { top: "0", s: "[4]" } }], ["top", "s"])).toBeNull();
  });
  it("finds the first wrong cell", () => {
    const d = firstDivergence(real, [{ line: 1, vars: { top: "0", s: "[4]" } }, { line: 2, vars: { top: "2", s: "[4, 7]" } }, { line: 3, vars: { top: "9", s: "[]" } }], ["top", "s"]);
    expect(d).toMatchObject({ step: 1, line: 2, variable: "top", expected: "1", got: "2" });
  });
});
