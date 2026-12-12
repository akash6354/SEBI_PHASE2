/** Server-side syntax highlighting with Shiki. Returns one HTML string per line (dual light/dark colours). */
import "server-only";
import { createHighlighter, type Highlighter } from "shiki";

const LANG_MAP: Record<string, string> = { c: "c", cpp: "cpp", java: "java", python: "python", json: "json", text: "text", regex: "regexp", pseudo: "text" };

let hp: Promise<Highlighter> | null = null;
function highlighter() {
  if (!hp) hp = createHighlighter({ themes: ["github-light", "github-dark"], langs: ["c", "cpp", "java", "python", "json", "regexp"] });
  return hp;
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const cache = new Map<string, string[]>();

export async function highlightLines(code: string, lang: string | null): Promise<string[]> {
  const l = LANG_MAP[lang ?? "text"] ?? "text";
  const key = `${l}\u0000${code}`;
  const hit = cache.get(key);
  if (hit) return hit;
  let out: string[];
  if (l === "text") out = code.split("\n").map(esc);
  else {
    const h = await highlighter();
    const { tokens } = h.codeToTokens(code, { lang: l as "c", themes: { light: "github-light", dark: "github-dark" }, defaultColor: false });
    out = tokens.map((line) =>
      line
        .map((t) => {
          const style = t.htmlStyle ? Object.entries(t.htmlStyle).map(([k, v]) => `${k}:${v}`).join(";") : "";
          return style ? `<span style="${style}">${esc(t.content)}</span>` : esc(t.content);
        })
        .join(""),
    );
  }
  if (cache.size > 5000) cache.clear();
  cache.set(key, out);
  return out;
}
