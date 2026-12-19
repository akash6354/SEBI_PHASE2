import { describe, expect, it } from "vitest";
import { displayOptions, isOrderedLabels } from "@/lib/writing/options";

describe("displayOptions", () => {
  const opts = ["right", "wrong 1", "wrong 2", "wrong 3"];

  it("is a permutation of the input", () => {
    expect([...displayOptions("drl-x-1", opts)].sort()).toEqual([...opts].sort());
  });

  it("is deterministic for the same id", () => {
    expect(displayOptions("drl-x-1", opts)).toEqual(displayOptions("drl-x-1", opts));
  });

  it("does not mutate its input", () => {
    const copy = [...opts];
    displayOptions("drl-x-2", opts);
    expect(opts).toEqual(copy);
  });

  it("spreads the first-listed answer across positions over many ids", () => {
    const counts = [0, 0, 0, 0];
    for (let i = 0; i < 400; i++) counts[displayOptions(`drl-t-${i}`, opts).indexOf("right")]++;
    for (const c of counts) expect(c).toBeGreaterThan(60);
  });

  it("keeps ordered labels in order", () => {
    expect(displayOptions("drl-sva-1", ["A", "B", "C", "D"])).toEqual(["A", "B", "C", "D"]);
    expect(displayOptions("drl-coh-212", ["Sentence 1", "Sentence 2", "Sentence 3", "Sentence 4"])).toEqual(["Sentence 1", "Sentence 2", "Sentence 3", "Sentence 4"]);
    expect(isOrderedLabels(["(A)", "(B)"])).toBe(true);
    expect(isOrderedLabels(["A lot", "B"])).toBe(false);
  });
});
