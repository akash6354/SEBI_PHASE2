import { describe, expect, it } from "vitest";
import { liftedPhrases, wordCount, runChecks, passiveCount, repeatedWords, wpm } from "@/lib/writing/checks";

const passage = "Financial inclusion means that individuals and businesses have access to useful and affordable financial products that meet their needs.";

describe("writing checks", () => {
  it("counts words", () => expect(wordCount(" one two  three\nfour ")).toBe(4));
  it("finds lifted runs of 5+ words, merging overlapping matches", () => {
    const ans = "In short, individuals and businesses have access to useful and affordable products.";
    expect(liftedPhrases(ans, passage)).toEqual(["individuals and businesses have access to useful and affordable"]);
    expect(liftedPhrases("People can get cheap banking services.", passage)).toEqual([]);
  });
  it("précis compression and title", () => {
    const r = runChecks({ kind: "precis", text: "Inclusion\nAffordable finance should reach everyone who needs it today.", source: passage + " " + passage, requireTitle: true });
    expect(r.titlePresent).toBe(true);
    expect(r.compressionRatio).toBeCloseTo(9 / 38, 2);
    expect(r.compressionOk).toBe(false);
  });
  it("flags a missing title", () => {
    expect(runChecks({ kind: "precis", text: "This is a sentence that ends with a stop.\nMore.", source: passage, requireTitle: true }).titlePresent).toBe(false);
  });
  it("counts passive constructions", () => {
    expect(passiveCount("The report was written by the team. Rules are made to be followed.").count).toBe(3);
    expect(passiveCount("The team wrote the report.").count).toBe(0);
  });
  it("finds repeated content words", () => {
    expect(repeatedWords("market market market market rises", 4)).toEqual([{ word: "market", count: 4 }]);
  });
  it("computes words per minute", () => expect(wpm(60, 120000)).toBe(30));
  it("reports limits", () => {
    const r = runChecks({ kind: "essay", text: "word ".repeat(450), limit: 400, target: 350 });
    expect(r.withinLimit).toBe(false);
    expect(r.notes[0]).toMatch(/Over the word limit by 50/);
  });
});
