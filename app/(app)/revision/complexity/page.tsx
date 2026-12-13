import fs from "node:fs";
import path from "node:path";
import { requireUser } from "@/lib/identity";
import { PrintButton } from "@/components/print-button";

export const metadata = { title: "Complexity table" };

type Table = { columns: string[]; rows: string[][] };
const TITLES: Record<string, string> = { sorting: "Sorting", structures: "Data structure operations", searching: "Searching", patterns: "Pattern searching", dp: "Dynamic programming", recurrences: "Common recurrences" };

export default async function ComplexityPage() {
  await requireUser();
  const data = JSON.parse(fs.readFileSync(path.join(process.cwd(), "content", "revision", "complexity.json"), "utf8")) as Record<string, Table>;
  return (
    <div className="space-y-5">
      <div className="flex items-center"><h1 className="text-2xl font-semibold">Master complexity table</h1><span className="ml-auto"><PrintButton /></span></div>
      {Object.entries(data).map(([k, t]) => (
        <section key={k} className="overflow-x-auto rounded-xl border p-4 print:break-inside-avoid">
          <h2 className="mb-2 font-semibold">{TITLES[k] ?? k}</h2>
          <table className="w-full text-sm">
            <thead><tr>{t.columns.map((c) => <th key={c} className="border-b px-2 py-1 text-left font-medium text-muted-foreground">{c}</th>)}</tr></thead>
            <tbody>{t.rows.map((r) => <tr key={r[0]} className="border-b last:border-0">{r.map((c, i) => <td key={i} className={i === 0 ? "px-2 py-1 font-medium" : "px-2 py-1 font-mono text-xs"}>{c}</td>)}</tr>)}</tbody>
          </table>
        </section>
      ))}
    </div>
  );
}
