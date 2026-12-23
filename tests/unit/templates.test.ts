import { describe, expect, it } from "vitest";
import { loadTemplates } from "@/lib/templates/pool";
import { loadSyllabus } from "@/lib/content/syllabus";
import { literal, q } from "@/lib/templates/kit";

describe("template kit", () => {
  it("escapes quotes and backslashes for string literals", () => {
    expect(q('a"b\\c')).toBe('"a\\"b\\\\c"');
  });
  it("literal programs print each line", () => {
    expect(literal("python", "x=1\ny")).toBe('print("x=1")\nprint("y")');
    expect(literal("java", "z")).toContain('System.out.println("z");');
    expect(literal("cpp", "z")).toContain('std::cout << "z" << std::endl;');
  });
});

// Templates written before the unique-tag rule reuse a tag across mutations within an instance (the served
// whyWrong then comes from the first mutation with that tag). New templates must not; fix these on their next version.
const LEGACY_DUP_TAGS = new Set(["tpl-binary-search-probes", "tpl-bst-delete-preorder", "tpl-bst-preorder", "tpl-bt-traversal", "tpl-c3-super-chain", "tpl-compound-sequence", "tpl-cpp-diamond-init", "tpl-ctor-call-trace", "tpl-ctor-dtor-order", "tpl-dispatch-trace", "tpl-div-mod-signs", "tpl-dp-linear-table", "tpl-fast-modpow", "tpl-hash-probe-table", "tpl-incdec-sequence", "tpl-insertion-passes", "tpl-java-overload-resolution", "tpl-kadane", "tpl-kmp-lps", "tpl-late-binding", "tpl-lomuto-partition", "tpl-map-semantics", "tpl-nested-aliasing", "tpl-nested-break", "tpl-occ-count-locate", "tpl-overflow-wrap", "tpl-pairs-dedup", "tpl-pointer-steps", "tpl-pre-post-recursion", "tpl-precedence-assoc", "tpl-prefix-range-sum", "tpl-private-per-class", "tpl-ref-dynamic", "tpl-rk-hits", "tpl-rotate90", "tpl-selection-passes", "tpl-short-circuit", "tpl-sort-stability", "tpl-sparse-triplets", "tpl-spiral", "tpl-stk-infix-postfix", "tpl-stk-infix-trace", "tpl-string-immut-ops", "tpl-substring-extract", "tpl-switch-fallthrough"]);

describe("templates", async () => {
  const syl = loadSyllabus();
  const { templates, errors } = await loadTemplates();
  it("load without errors", () => expect(errors).toEqual([]));
  for (const { template: t } of templates) {
    it(`${t.id}: tags, subconcepts and determinism`, () => {
      for (const n of t.nodeIds) expect(syl.byId.get(n)?.isLeaf, n).toBe(true);
      const allSubs = new Set(syl.nodes.flatMap((n) => n.subconcepts));
      for (const n of t.nodeIds) {
        const node = syl.byId.get(n)!;
        expect(node.applicableQuestionTypes, `${t.id} type ${t.type} on ${n}`).toContain(t.type);
        if (node.applicableLanguages.length && t.nodeIds.length === 1)
          for (const l of t.languages) expect(node.applicableLanguages, `${t.id} language ${l} on ${n}`).toContain(l);
      }
      const subs = new Set(t.nodeIds.flatMap((n) => syl.byId.get(n)?.subconcepts ?? []));
      for (const s of t.subconcepts) expect(subs.has(s), `${t.id} subconcept ${s}`).toBe(true);
      let made = 0;
      for (let seed = 1; seed <= Math.min(t.seeds, 24); seed++) {
        const a = t.generate(seed);
        if (!a) continue;
        made++;
        const b = t.generate(seed)!;
        expect(JSON.stringify(b.code)).toBe(JSON.stringify(a.code));
        expect(a.mutations.length, `${t.id} mutations`).toBeGreaterThanOrEqual(3);
        // whyWrong is looked up by tag when the pool is served, so a tag may appear once per instance
        const tags = a.mutations.map((m) => m.tag);
        if (!LEGACY_DUP_TAGS.has(t.id)) expect(new Set(tags).size, `${t.id} duplicate mutation tags ${tags.join(",")}`).toBe(tags.length);
        for (const m of a.mutations) {
          expect(syl.misconceptions.has(m.tag), `${t.id} misconception ${m.tag}`).toBe(true);
          expect(m.whyWrong.length).toBeGreaterThan(10);
        }
        for (const l of t.languages) if (a.code[l]) expect(a.mutations.some((m) => m.code[l]), `${t.id} ${l}`).toBe(true);
        for (const tags of Object.values(a.lineTags)) for (const tag of Object.values(tags ?? {})) expect(allSubs.has(tag), `${t.id} lineTag ${tag}`).toBe(true);
      }
      expect(made, `${t.id} yields instances`).toBeGreaterThan(0);
    });
  }
});
