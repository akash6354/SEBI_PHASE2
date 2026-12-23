/**
 * Helpers for regex templates: one pattern written once, emitted as a Python raw string and as a Java string
 * literal (backslashes doubled). Programs print one line per (pattern, text) pair.
 */
import { javaProg } from "./kit";

export const pyRaw = (pat: string) => `r"${pat.replace(/"/g, '\\"')}"`;
export const javaLit = (pat: string) => `"${pat.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;

/**
 * findall-style output: every match of each pattern in its text, joined with "," (or "-" when none), one per line.
 * Pass `group` (0 = whole match) whenever the pattern contains a capture group: Python's findall would otherwise
 * return the groups instead of the whole match.
 */
export function findAllProgram(lang: "python" | "java", pairs: { pat: string; text: string; group?: number }[]): string {
  if (lang === "python") {
    return [
      "import re",
      ...pairs.map(({ pat, text, group }) => `print(",".join(${group !== undefined ? `m.group(${group}) for m in re.finditer(${pyRaw(pat)}, "${text}")` : `re.findall(${pyRaw(pat)}, "${text}")`}) or "-")`),
    ].join("\n");
  }
  return javaProg([
    ...pairs.flatMap(({ pat, text, group }, i) => [
      `Matcher m${i} = Pattern.compile(${javaLit(pat)}).matcher("${text}");`,
      `List<String> r${i} = new ArrayList<>();`,
      `while (m${i}.find()) r${i}.add(m${i}.group(${group ?? 0}));`,
      `System.out.println(r${i}.isEmpty() ? "-" : String.join(",", r${i}));`,
    ]),
  ], "", "import java.util.ArrayList;\nimport java.util.List;\nimport java.util.regex.Matcher;\nimport java.util.regex.Pattern;");
}
