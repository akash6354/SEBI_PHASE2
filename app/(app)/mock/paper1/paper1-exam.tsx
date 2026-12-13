"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { wordCount } from "@/lib/writing/checks";

export function StartPaper1() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <div className="mx-auto max-w-xl space-y-3 py-6">
      <h1 className="text-2xl font-semibold">Paper 1 mock</h1>
      <p className="text-sm text-muted-foreground">One essay, one précis and one comprehension, under the configured total time. Type as in the exam: no spellcheck, no paste.</p>
      <Button disabled={busy} onClick={async () => {
        setBusy(true);
        const r = await fetch("/api/mocks/paper1", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "create" }) });
        const { id } = await r.json();
        router.push(`/mock/paper1?id=${id}`);
      }}>{busy ? "Preparing…" : "Start"}</Button>
    </div>
  );
}

type Task = { id: string; kind: string; content: Record<string, unknown> };

export function Paper1Exam({ id, secondsLeft, sections, tasks }: { id: string; secondsLeft: number; sections: { kind: string; title: string; marks: number; suggestedMinutes?: number }[]; tasks: Task[] }) {
  const router = useRouter();
  const [left, setLeft] = useState(secondsLeft);
  const [tab, setTab] = useState(tasks[0]?.id);
  const [texts, setTexts] = useState<Record<string, string>>(() => {
    try { return JSON.parse(localStorage.getItem(`p1mock:${id}`) ?? "{}"); } catch { return {}; }
  });
  const [busy, setBusy] = useState(false);
  useEffect(() => { const t = setInterval(() => setLeft((x) => x - 1), 1000); return () => clearInterval(t); }, []);
  useEffect(() => { try { localStorage.setItem(`p1mock:${id}`, JSON.stringify(texts)); } catch {} }, [texts, id]);
  const submit = async () => {
    setBusy(true);
    await fetch("/api/mocks/paper1", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "submit", id, texts }) });
    router.refresh();
  };
  useEffect(() => { if (left <= 0 && !busy) void submit(); });
  const t = tasks.find((x) => x.id === tab)!;
  const c = t?.content ?? {};
  const qs = (c.questions as { q: string; marks: number }[] | undefined) ?? [];
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2 rounded-xl border px-3 py-2 text-sm">
        {tasks.map((x) => {
          const sec = sections.find((s) => s.kind === x.kind);
          return <button key={x.id} onClick={() => setTab(x.id)} className={cn("rounded-full border px-3 py-1", tab === x.id && "border-primary bg-primary/10")}>{sec?.title ?? x.kind} ({sec?.marks}) · {wordCount(texts[x.id] ?? "")}w</button>;
        })}
        <span className={cn("ml-auto font-mono text-base", left < 300 && "text-bad")}>{Math.floor(Math.max(0, left) / 60)}:{String(Math.max(0, left) % 60).padStart(2, "0")}</span>
        <Button size="sm" variant="destructive" disabled={busy} onClick={() => { if (confirm("Submit all three sections?")) void submit(); }}>{busy ? "Grading…" : "Submit paper"}</Button>
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        <div className="max-h-[70vh] overflow-auto rounded-xl border p-4 text-sm leading-7" onCopy={(e) => e.preventDefault()}>
          {t.kind === "essay" ? <p className="text-lg font-medium">{String(c.topic)}</p> : <><p className="font-medium">{String(c.title)}</p><p className="whitespace-pre-wrap">{String(c.passage)}</p></>}
          {t.kind === "precis" && <p className="mt-2 text-xs text-muted-foreground">Write about one-third of {String(c.passage).split(/\s+/).length} words, with a title on the first line.</p>}
          {qs.length > 0 && <ol className="mt-3 list-decimal space-y-1 pl-5">{qs.map((q) => <li key={q.q}>{q.q} <span className="text-xs text-muted-foreground">({q.marks})</span></li>)}</ol>}
        </div>
        <textarea
          key={t.id}
          aria-label={`${t.kind} answer`}
          value={texts[t.id] ?? ""}
          onChange={(e) => setTexts((x) => ({ ...x, [t.id]: e.target.value }))}
          onPaste={(e) => e.preventDefault()}
          spellCheck={false} autoCorrect="off" autoComplete="off" autoCapitalize="off"
          placeholder={t.kind === "comprehension" ? "Q1. …\n\nQ2. …" : t.kind === "precis" ? "Title\nYour précis…" : "Your essay…"}
          className="min-h-[60vh] w-full rounded-xl border bg-background p-4 text-[15px] leading-7"
        />
      </div>
    </div>
  );
}
