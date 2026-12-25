import { describe, expect, it } from "vitest";
import { loadSyllabus } from "@/lib/content/syllabus";

// D-037: language-specific topics name the languages the balance check compares; everything else balances all of them.
describe("balanceLanguages", () => {
  const syl = loadSyllabus();
  const node = (id: string) => syl.nodes.find((n) => n.id === id)!;

  it("is set only for the language-specific topics and stays within their applicable languages", () => {
    for (const n of syl.nodes) {
      for (const l of n.balanceLanguages) {
        if (n.applicableLanguages.length) expect(n.applicableLanguages).toContain(l);
      }
    }
    expect(node("oop.encap.python-conventions").balanceLanguages).toEqual(["python"]);
    expect(node("oop.poly.overloading").balanceLanguages).toEqual(["cpp", "java"]);
  });

  it("defaults to empty, so language-neutral topics keep balancing every language", () => {
    expect(node("ds.array.basics").balanceLanguages).toEqual([]);
  });
});
