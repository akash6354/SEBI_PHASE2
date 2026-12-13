"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { offlineDb, type PackMeta } from "@/lib/offline/db";
import { enqueue, pendingCount } from "@/lib/offline/queue";
import type { ServedQuestion } from "@/lib/learner/session";
import { ExplanationText } from "@/components/explanation-text";

export function OfflinePractice() {
  const [packs, setPacks] = useState<PackMeta[] | null>(null);
  const [pack, setPack] = useState<PackMeta | null>(null);
  const [q, setQ] = useState<ServedQuestion | null>(null);
  const [chosen, setChosen] = useState<string | null | undefined>(undefined);
  const [pending, setPending] = useState(0);
  const [stats, setStats] = useState({ n: 0, ok: 0 });
  const seen = useRef(new Set<string>());
  const t0 = useRef(Date.now());

  useEffect(() => {
    offlineDb().packs.toArray().then(setPacks).catch(() => setPacks([]));
    pendingCount().then(setPending).catch(() => {});
  }, []);

  const next = useCallback(async (p: PackMeta) => {
    const all = await offlineDb().questions.where("nodeIds").anyOf(p.nodeIds).toArray();
    const fresh = all.filter((x) => !seen.current.has(x.id));
    const pool = fresh.length ? fresh : all;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    if (!pick) return setQ(null);
    seen.current.add(pick.id);
    setQ(pick.data as unknown as ServedQuestion);
    setChosen(undefined);
    t0.current = Date.now();
  }, []);

  const answer = async (opt: string | null) => {
    if (!q || chosen !== undefined) return;
    setChosen(opt);
    setStats((s) => ({ n: s.n + 1, ok: s.ok + (opt === q.correctOption ? 1 : 0) }));
    await enqueue("attempt", { questionId: q.id, chosenOption: opt, skipped: opt === null, notSure: false, confidence: null, timeMs: Date.now() - t0.current, mode: "custom", sessionId: null });
    setPending(await pendingCount());
  };

  if (packs === null) return <div className="h-24 animate-pulse rounded-xl bg-muted" />;
  if (!pack)
    return packs.length === 0 ? (
      <p className="rounded-xl border p-4 text-sm">No packs downloaded yet. While online, open a topic and choose “Download for offline”.</p>
    ) : (
      <ul className="divide-y rounded-xl border">
        {packs.map((p) => (
          <li key={p.id} className="flex items-center gap-3 px-4 py-3 text-sm">
            <span className="font-medium">{p.label}</span>
            <span className="text-muted-foreground">{p.questionCount} questions · saved {new Date(p.savedAt).toLocaleDateString()}</span>
            <Button size="sm" className="ml-auto" onClick={() => { setPack(p); void next(p); }}>Practise</Button>
          </li>
        ))}
      </ul>
    );

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <button className="underline" onClick={() => setPack(null)}>← packs</button>
        <span>{pack.label}</span>
        <span className="ml-auto">{stats.ok}/{stats.n} correct · {pending} answers waiting to sync</span>
      </div>
      {q && (
        <div className="space-y-3 rounded-xl border p-4">
          <p className="text-xs text-muted-foreground">{q.typeLabel} · {q.difficulty}{q.language ? ` · ${q.language}` : ""}</p>
          <p className="whitespace-pre-wrap">{q.stem}</p>
          {q.codeHtml && (
            <pre className="code-lines overflow-x-auto rounded-lg border bg-code-bg py-2 font-mono text-[13px] leading-6">
              {q.codeHtml.map((h, i) => <div key={i} className="flex px-3"><span className="mr-3 w-6 select-none text-right text-muted-foreground/60">{i + 1}</span><span dangerouslySetInnerHTML={{ __html: h || " " }} /></div>)}
            </pre>
          )}
          <div className="grid gap-2">
            {q.options.map((o, i) => (
              <button key={o.id} disabled={chosen !== undefined} onClick={() => answer(o.id)}
                className={cn("flex gap-3 rounded-lg border px-3 py-2 text-left", chosen !== undefined && o.id === q.correctOption && "border-ok bg-ok/10", chosen === o.id && o.id !== q.correctOption && "border-bad bg-bad/10")}>
                <kbd className="rounded border bg-muted px-1.5 font-mono text-xs">{i + 1}</kbd><span className="whitespace-pre-wrap font-mono text-sm">{o.text}</span>
              </button>
            ))}
          </div>
          {chosen === undefined ? <Button variant="ghost" size="sm" onClick={() => answer(null)}>I don&apos;t know</Button> : (
            <div className="space-y-2 text-sm">
              <ExplanationText text={q.explanation} />
              {chosen && chosen !== q.correctOption && <p className="text-muted-foreground">{q.feedback[chosen]?.whyWrong}</p>}
              <Button size="sm" onClick={() => next(pack)}>Next</Button>
            </div>
          )}
        </div>
      )}
      <p className="text-xs text-muted-foreground"><Link href="/dashboard" className="underline">Back to the app</Link> (needs a connection)</p>
    </div>
  );
}
