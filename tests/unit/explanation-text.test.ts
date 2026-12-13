import { describe, expect, it } from "vitest";
import { splitExplanation } from "@/components/explanation-text";

describe("splitExplanation", () => {
  it("turns runs of pipe-separated lines into a table and keeps prose as text", () => {
    const blocks = splitExplanation("Intro line.\n\nchar | action | stack\na  | push a | a\n+  | push + | a+\nResult: ab+");
    expect(blocks.map((b) => b.kind)).toEqual(["text", "table", "text"]);
    const t = blocks[1];
    expect(t.kind === "table" && t.rows).toEqual([["char", "action", "stack"], ["a", "push a", "a"], ["+", "push +", "a+"]]);
  });
  it("does not treat a single pipe as a table", () => {
    expect(splitExplanation("a | b").map((b) => b.kind)).toEqual(["text"]);
  });
});
