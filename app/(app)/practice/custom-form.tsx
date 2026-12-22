"use client";
import { useMemo, useState } from "react";
import { StartSessionButton } from "@/components/start-session-button";
import { cn } from "@/lib/utils";

const TYPES = [
  ["output", "Output"], ["trace", "Trace"], ["bug", "Bug"], ["error_class", "Error class"], ["syntax", "Syntax"], ["fill_line", "Fill line"],
  ["compute", "What it computes"], ["logic_flow", "Logic flow"], ["complexity", "Complexity"], ["data_analysis", "Data analysis"], ["equivalence", "Equivalence"], ["concept", "Concept"],
] as const;
const DIFFS = [["easy", "Easy"], ["medium", "Medium"], ["hard", "Hard"], ["exam_plus", "Exam+"]] as const;
const LANGS = [["c", "C"], ["cpp", "C++"], ["java", "Java"], ["python", "Python"]] as const;

function toggle<T>(xs: T[], x: T) {
  return xs.includes(x) ? xs.filter((y) => y !== x) : [...xs, x];
}

export function CustomPracticeForm({ tracks, topics }: { tracks: { id: string; title: string }[]; topics: { id: string; title: string; track: string }[] }) {
  const [tr, setTr] = useState<string[]>([]);
  const [nodes, setNodes] = useState<string[]>([]);
  const [types, setTypes] = useState<string[]>([]);
  const [diffs, setDiffs] = useState<string[]>([]);
  const [langs, setLangs] = useState<string[]>([]);
  const [unseen, setUnseen] = useState(false);
  const [wrong, setWrong] = useState(false);
  const [doubtsOnly, setDoubtsOnly] = useState(false);
  const [count, setCount] = useState(20);
  const shownTopics = useMemo(() => topics.filter((t) => !tr.length || tr.includes(t.track)), [topics, tr]);
  return (
    <div className="space-y-3 text-sm">
      <Row label="Track">{tracks.map((t) => <Chip key={t.id} on={tr.includes(t.id)} onClick={() => setTr(toggle(tr, t.id))}>{t.title}</Chip>)}</Row>
      <Row label="Topic">
        <select multiple value={nodes} onChange={(e) => setNodes([...e.target.selectedOptions].map((o) => o.value))} className="h-32 w-full rounded-md border bg-background p-1 text-sm sm:w-[28rem]" aria-label="Topics (hold Ctrl to pick several)">
          {shownTopics.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
        </select>
      </Row>
      <Row label="Difficulty">{DIFFS.map(([v, l]) => <Chip key={v} on={diffs.includes(v)} onClick={() => setDiffs(toggle(diffs, v))}>{l}</Chip>)}</Row>
      <details className="space-y-3">
        <summary className="cursor-pointer text-xs text-muted-foreground hover:text-foreground">More filters: question type, language, unseen or wrong before</summary>
        <div className="mt-3 space-y-3">
          <Row label="Type">{TYPES.map(([v, l]) => <Chip key={v} on={types.includes(v)} onClick={() => setTypes(toggle(types, v))}>{l}</Chip>)}</Row>
          <Row label="Language">{LANGS.map(([v, l]) => <Chip key={v} on={langs.includes(v)} onClick={() => setLangs(toggle(langs, v))}>{l}</Chip>)}</Row>
          <Row label="Only">
            <Chip on={unseen} onClick={() => setUnseen(!unseen)}>Not seen yet</Chip>
            <Chip on={wrong} onClick={() => setWrong(!wrong)}>Got wrong before</Chip>
            <Chip on={doubtsOnly} onClick={() => setDoubtsOnly(!doubtsOnly)}>Topics with doubts</Chip>
          </Row>
        </div>
      </details>
      <Row label="Questions"><input type="number" min={5} max={100} value={count} onChange={(e) => setCount(Number(e.target.value) || 20)} className="w-20 rounded border bg-background px-2 py-1" /></Row>
      <StartSessionButton mode="custom" target={count} filters={{ tracks: tr, nodeIds: nodes, types: types as never, difficulties: diffs, languages: langs, unseenOnly: unseen, wrongBefore: wrong, doubtsOnly }} back="/practice">
        Start practice
      </StartSessionButton>
    </div>
  );
}

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick} className={cn("rounded-full px-3 py-1 text-xs", on ? "bg-primary/20 text-brand" : "bg-secondary text-muted-foreground hover:text-foreground")}>{children}</button>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-start gap-1.5">
      <span className="w-20 shrink-0 pt-0.5 text-xs text-muted-foreground">{label}</span>
      <div className="flex flex-1 flex-wrap gap-1">{children}</div>
    </div>
  );
}
