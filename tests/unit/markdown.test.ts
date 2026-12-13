import { describe, expect, it } from "vitest";
import { inlineText, parseInline, parseMarkdown, type Block } from "@/lib/markdown";

const kinds = (bs: Block[]) => bs.map((b) => b.t);

describe("parseMarkdown", () => {
  it("parses headings, paragraphs and keeps single newlines as line breaks", () => {
    const bs = parseMarkdown("### Why it fails\nFirst line\nsecond line\n\nNext para");
    expect(kinds(bs)).toEqual(["h", "p", "p"]);
    expect(bs[0]).toMatchObject({ t: "h", level: 3 });
    const p = bs[1] as Extract<Block, { t: "p" }>;
    expect(p.c.map((n) => n.t)).toEqual(["text", "br", "text"]);
  });

  it("parses GFM tables with alignment and inline formatting in cells", () => {
    const bs = parseMarkdown("| Step | Stack |\n|:---|---:|\n| 1 | **a** |\n| 2 | `b` |");
    expect(kinds(bs)).toEqual(["table"]);
    const t = bs[0] as Extract<Block, { t: "table" }>;
    expect(t.align).toEqual(["left", "right"]);
    expect(t.rows).toHaveLength(2);
    expect(t.rows[0][1][0].t).toBe("strong");
    expect(t.rows[1][1][0].t).toBe("code");
  });

  it("accepts pipe tables without a separator row", () => {
    const t = parseMarkdown("| a | b |\n| 1 | 2 |")[0] as Extract<Block, { t: "table" }>;
    expect(t.t).toBe("table");
    expect(inlineText(t.head[0])).toBe("a");
    expect(t.rows).toHaveLength(1);
  });

  it("parses bullet and numbered lists, nesting and blank lines between items", () => {
    const bs = parseMarkdown("1. First\n2. Second\n   - nested *one*\n\n3. Third\n\n- a\n- b");
    expect(kinds(bs)).toEqual(["list", "list"]);
    const ol = bs[0] as Extract<Block, { t: "list" }>;
    expect(ol.ordered).toBe(true);
    expect(ol.items).toHaveLength(3);
    expect(kinds(ol.items[1])).toEqual(["p", "list"]);
    expect((bs[1] as Extract<Block, { t: "list" }>).items).toHaveLength(2);
  });

  it("keeps fenced code verbatim, and an unclosed fence (streaming) runs to the end", () => {
    const bs = parseMarkdown("```java\nint **x** = 1;\n```\nafter");
    expect(bs[0]).toEqual({ t: "code", lang: "java", v: "int **x** = 1;" });
    expect(kinds(parseMarkdown("text\n```py\nprint(1)"))).toEqual(["p", "code"]);
  });

  it("parses quotes and horizontal rules", () => {
    expect(kinds(parseMarkdown("> note\n\n---\n\ntext"))).toEqual(["quote", "hr", "p"]);
  });
});

describe("parseInline", () => {
  it("handles bold, italic, strike and code", () => {
    expect(parseInline("**b** *i* ~~s~~ `c`").filter((n) => n.t !== "text").map((n) => n.t)).toEqual(["strong", "em", "del", "code"]);
  });

  it("leaves snake_case, a * b and lone asterisks alone", () => {
    expect(parseInline("call my_var_name now")).toEqual([{ t: "text", v: "call my_var_name now" }]);
    expect(parseInline("a * b * c")).toEqual([{ t: "text", v: "a * b * c" }]);
    expect(parseInline("2 ** 3")).toEqual([{ t: "text", v: "2 ** 3" }]);
  });

  it("only links http(s) URLs", () => {
    expect(parseInline("[docs](https://example.com)")[0]).toMatchObject({ t: "link", href: "https://example.com" });
    expect(parseInline("[x](javascript:alert(1))").some((n) => n.t === "link")).toBe(false);
  });

  it("supports backslash escapes", () => {
    expect(inlineText(parseInline("\\*not italic\\*"))).toBe("*not italic*");
  });
});
