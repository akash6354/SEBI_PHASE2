/**
 * Renders an explanation: normal lines as paragraphs, and any run of lines that contain " | " (the step
 * tables in generated explanations: "char | action | stack | output") as a real, horizontally scrollable table.
 */
import { cn } from "@/lib/utils";

type Block = { kind: "text"; lines: string[] } | { kind: "table"; rows: string[][] };

export function splitExplanation(text: string): Block[] {
  const blocks: Block[] = [];
  for (const raw of text.split("\n")) {
    const line = raw.replace(/\s+$/, "");
    const isRow = (line.match(/\|/g) ?? []).length >= 2;
    const last = blocks[blocks.length - 1];
    if (isRow) {
      const cells = line.split("|").map((c) => c.trim());
      if (last?.kind === "table") last.rows.push(cells);
      else blocks.push({ kind: "table", rows: [cells] });
    } else if (last?.kind === "text") last.lines.push(line);
    else blocks.push({ kind: "text", lines: [line] });
  }
  return blocks;
}

export function ExplanationText({ text, className }: { text: string; className?: string }) {
  return (
    <div className={cn("space-y-2 text-sm leading-relaxed", className)}>
      {splitExplanation(text).map((b, i) =>
        b.kind === "text" ? (
          <p key={i} className="whitespace-pre-wrap">{b.lines.join("\n").trim()}</p>
        ) : (
          <div key={i} className="overflow-x-auto rounded-lg border">
            <table className="w-full min-w-max border-collapse text-xs">
              <thead>
                <tr className="bg-muted">
                  {b.rows[0].map((c, j) => <th key={j} className="whitespace-nowrap border-b px-2 py-1.5 text-left font-semibold">{c}</th>)}
                </tr>
              </thead>
              <tbody>
                {b.rows.slice(1).map((r, k) => (
                  <tr key={k} className="even:bg-muted/40">
                    {r.map((c, j) => <td key={j} className="whitespace-nowrap border-t px-2 py-1 font-mono">{c}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ),
      )}
    </div>
  );
}
