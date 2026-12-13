/**
 * A small, dependency-free Markdown parser for AI replies (tutor chat, feedback). It produces a plain AST that
 * components/markdown.tsx renders as React elements — never as raw HTML — so model output cannot inject markup.
 *
 * Supported: ATX headings, paragraphs (single newlines kept as line breaks), bullet / numbered lists (nested by
 * indentation), fenced code blocks (an unclosed fence runs to the end, which keeps streaming output stable),
 * GFM tables (with or without a separator row), block quotes, horizontal rules, and inline `code`, **bold**,
 * *italic*, ~~strike~~ and [links](https://…). Underscores inside words (snake_case) are left alone.
 */

export type Inline =
  | { t: "text"; v: string }
  | { t: "code"; v: string }
  | { t: "strong"; c: Inline[] }
  | { t: "em"; c: Inline[] }
  | { t: "del"; c: Inline[] }
  | { t: "link"; href: string; c: Inline[] }
  | { t: "br" };

export type Align = "left" | "center" | "right" | null;

export type Block =
  | { t: "h"; level: number; c: Inline[] }
  | { t: "p"; c: Inline[] }
  | { t: "code"; lang: string; v: string }
  | { t: "list"; ordered: boolean; start: number; items: Block[][] }
  | { t: "table"; align: Align[]; head: Inline[][]; rows: Inline[][][] }
  | { t: "quote"; c: Block[] }
  | { t: "hr" };

const FENCE = /^\s{0,3}(`{3,}|~{3,})\s*([\w+#.-]*)/;
const HEADING = /^\s{0,3}(#{1,6})\s+(.*?)\s*#*\s*$/;
const HR = /^\s{0,3}([-*_])(?:\s*\1){2,}\s*$/;
const LIST_ITEM = /^(\s*)([-*+•]|\d{1,9}[.)])\s+(.*)$/;
const QUOTE = /^\s{0,3}>\s?(.*)$/;
const TABLE_SEP = /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/;

const isBlank = (l: string) => l.trim() === "";
const pipeCount = (l: string) => (l.replace(/\\\|/g, "").match(/\|/g) ?? []).length;
const indentOf = (l: string) => l.replace(/\t/g, "    ").match(/^ */)![0].length;

function splitRow(line: string): string[] {
  let s = line.trim();
  if (s.startsWith("|")) s = s.slice(1);
  if (s.endsWith("|") && !s.endsWith("\\|")) s = s.slice(0, -1);
  const cells: string[] = [];
  let cur = "";
  for (let i = 0; i < s.length; i++) {
    if (s[i] === "\\" && s[i + 1] === "|") { cur += "|"; i++; }
    else if (s[i] === "|") { cells.push(cur.trim()); cur = ""; }
    else cur += s[i];
  }
  cells.push(cur.trim());
  return cells;
}

function isTableStart(lines: string[], i: number): boolean {
  const l = lines[i];
  if (pipeCount(l) < 1 || isBlank(l)) return false;
  const next = lines[i + 1];
  if (next !== undefined && TABLE_SEP.test(next) && next.includes("-")) return true;
  // Pipe rows without a separator: at least two consecutive lines that start with "|" and have ≥ 2 pipes.
  return l.trim().startsWith("|") && pipeCount(l) >= 2 && next !== undefined && next.trim().startsWith("|") && pipeCount(next) >= 2;
}

function startsBlock(lines: string[], i: number): boolean {
  const l = lines[i];
  return FENCE.test(l) || HEADING.test(l) || HR.test(l) || LIST_ITEM.test(l) || QUOTE.test(l) || isTableStart(lines, i);
}

export function parseMarkdown(text: string): Block[] {
  return parseLines(text.replace(/\r\n?/g, "\n").split("\n"));
}

function parseLines(lines: string[]): Block[] {
  const out: Block[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (isBlank(line)) { i++; continue; }

    const fence = line.match(FENCE);
    if (fence) {
      const marker = fence[1];
      const body: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith(marker)) body.push(lines[i++]);
      i++; // closing fence (or past the end)
      out.push({ t: "code", lang: fence[2] ?? "", v: body.join("\n") });
      continue;
    }

    const h = line.match(HEADING);
    if (h) { out.push({ t: "h", level: h[1].length, c: parseInline(h[2]) }); i++; continue; }

    if (HR.test(line)) { out.push({ t: "hr" }); i++; continue; }

    if (isTableStart(lines, i)) {
      const head = splitRow(line);
      i++;
      let align: Align[] = head.map(() => null);
      if (i < lines.length && TABLE_SEP.test(lines[i])) {
        align = splitRow(lines[i]).map((c) => (c.startsWith(":") && c.endsWith(":") ? "center" : c.endsWith(":") ? "right" : c.startsWith(":") ? "left" : null));
        i++;
      }
      const rows: Inline[][][] = [];
      while (i < lines.length && !isBlank(lines[i]) && pipeCount(lines[i]) >= 1) {
        const cells = splitRow(lines[i]);
        while (cells.length < head.length) cells.push("");
        rows.push(cells.slice(0, head.length).map(parseInline));
        i++;
      }
      out.push({ t: "table", align: head.map((_, k) => align[k] ?? null), head: head.map(parseInline), rows });
      continue;
    }

    if (QUOTE.test(line)) {
      const body: string[] = [];
      while (i < lines.length && QUOTE.test(lines[i])) body.push(lines[i++].match(QUOTE)![1]);
      out.push({ t: "quote", c: parseLines(body) });
      continue;
    }

    const li = line.match(LIST_ITEM);
    if (li) {
      const baseIndent = indentOf(line);
      const ordered = /\d/.test(li[2]);
      const items: Block[][] = [];
      while (i < lines.length) {
        const m = lines[i].match(LIST_ITEM);
        if (!m || indentOf(lines[i]) !== baseIndent || /\d/.test(m[2]) !== ordered) break;
        const itemLines = [m[3]];
        i++;
        // Continuation: indented lines (nested lists, wrapped text) or lazy text lines; a blank line ends the
        // item unless the next non-blank line is indented under it.
        while (i < lines.length) {
          const l = lines[i];
          if (isBlank(l)) {
            let j = i + 1;
            while (j < lines.length && isBlank(lines[j])) j++;
            if (j < lines.length && indentOf(lines[j]) > baseIndent) { itemLines.push(""); i = j; continue; }
            break;
          }
          if (indentOf(l) > baseIndent) { itemLines.push(l.replace(/\t/g, "    ").slice(Math.min(indentOf(l), baseIndent + 2))); i++; continue; }
          if (startsBlock(lines, i)) break;
          itemLines.push(l.trim());
          i++;
        }
        items.push(parseLines(itemLines));
        // Allow blank lines between items of the same list.
        let j = i;
        while (j < lines.length && isBlank(lines[j])) j++;
        const nm = j < lines.length ? lines[j].match(LIST_ITEM) : null;
        if (nm && indentOf(lines[j]) === baseIndent && /\d/.test(nm[2]) === ordered) i = j;
        else break;
      }
      out.push({ t: "list", ordered, start: ordered ? parseInt(li[2], 10) || 1 : 1, items });
      continue;
    }

    const para: string[] = [];
    while (i < lines.length && !isBlank(lines[i]) && (para.length === 0 || !startsBlock(lines, i))) para.push(lines[i++].trim());
    const c: Inline[] = [];
    para.forEach((p, k) => { if (k > 0) c.push({ t: "br" }); c.push(...parseInline(p)); });
    out.push({ t: "p", c });
  }
  return out;
}

const PUNCT_OR_SPACE = /[\s.,;:!?()[\]{}"'<>/\\-]/;

/** Find a closing delimiter for emphasis: not preceded by whitespace, and (for "_") not followed by a word char. */
function findClose(s: string, from: number, d: string): number {
  let k = from;
  while ((k = s.indexOf(d, k)) !== -1) {
    const before = s[k - 1];
    const after = s[k + d.length];
    const okBefore = before !== undefined && !/\s/.test(before);
    const okAfter = d[0] !== "_" || after === undefined || PUNCT_OR_SPACE.test(after);
    // A single "*" must not be half of a "**".
    const single = d.length === 1 && (s[k + 1] === d || s[k - 1] === d);
    if (okBefore && okAfter && !single && k > from) return k;
    k += d.length;
  }
  return -1;
}

export function parseInline(s: string): Inline[] {
  const out: Inline[] = [];
  let text = "";
  const flush = () => { if (text) { out.push({ t: "text", v: text }); text = ""; } };
  let i = 0;
  while (i < s.length) {
    const ch = s[i];

    if (ch === "\\" && i + 1 < s.length && /[\\`*_~[\]()#|>+\-.!]/.test(s[i + 1])) { text += s[i + 1]; i += 2; continue; }

    if (ch === "`") {
      const run = s.slice(i).match(/^`+/)![0];
      const end = s.indexOf(run, i + run.length);
      if (end !== -1) {
        flush();
        out.push({ t: "code", v: s.slice(i + run.length, end).replace(/^ (.*) $/, "$1") });
        i = end + run.length;
        continue;
      }
      text += run; i += run.length; continue;
    }

    if (ch === "[") {
      const m = s.slice(i).match(/^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/);
      if (m) { flush(); out.push({ t: "link", href: m[2], c: parseInline(m[1]) }); i += m[0].length; continue; }
    }

    const two = s.slice(i, i + 2);
    if (two === "**" || two === "__" || two === "~~") {
      const prev = s[i - 1];
      const leftOk = two !== "__" || prev === undefined || PUNCT_OR_SPACE.test(prev);
      const next = s[i + 2];
      if (leftOk && next !== undefined && !/\s/.test(next)) {
        const end = findClose(s, i + 2, two);
        if (end !== -1) {
          flush();
          const inner = parseInline(s.slice(i + 2, end));
          out.push(two === "~~" ? { t: "del", c: inner } : { t: "strong", c: inner });
          i = end + 2;
          continue;
        }
      }
    }

    if ((ch === "*" || ch === "_") && s[i + 1] !== ch) {
      const prev = s[i - 1];
      const leftOk = ch === "*" ? prev === undefined || prev !== "*" : prev === undefined || PUNCT_OR_SPACE.test(prev);
      const next = s[i + 1];
      if (leftOk && next !== undefined && !/\s/.test(next)) {
        const end = findClose(s, i + 1, ch);
        if (end !== -1) {
          flush();
          out.push({ t: "em", c: parseInline(s.slice(i + 1, end)) });
          i = end + 1;
          continue;
        }
      }
    }

    text += ch;
    i++;
  }
  flush();
  return out;
}

/** Plain text of inline nodes (for keys, titles and tests). */
export function inlineText(c: Inline[]): string {
  return c.map((n) => (n.t === "text" || n.t === "code" ? n.v : n.t === "br" ? "\n" : inlineText(n.c))).join("");
}
