"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Markdown, MarkdownInline } from "@/components/markdown";

type Result = { covered?: string[]; missing?: string[]; errors?: string[]; score?: number; feedback?: string; selfCheck?: string[]; error?: string };

export function ExplainBack({ nodeId, title, keyPoints }: { nodeId: string; title: string; keyPoints: string[] }) {
  const [text, setText] = useState("");
  const [res, setRes] = useState<Result | null>(null);
  const [ticks, setTicks] = useState<Record<number, boolean>>({});
  const [busy, setBusy] = useState(false);
  if (!keyPoints.length) return null;
  return (
    <div className="rounded-xl border p-4">
      <p className="mb-1 text-sm font-semibold">Explain it back</p>
      <p className="mb-2 text-xs text-muted-foreground">Explain “{title}” in your own words, as if teaching a friend.</p>
      <Textarea value={text} onChange={(e) => setText(e.target.value)} rows={4} />
      <Button size="sm" className="mt-2" disabled={busy || text.trim().split(/\s+/).length < 10} onClick={async () => {
        setBusy(true);
        try { setRes(await (await fetch("/api/explain", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ nodeId, text }) })).json()); }
        catch { setRes({ selfCheck: keyPoints }); }
        finally { setBusy(false); }
      }}>{busy ? "Checking…" : "Check"}</Button>
      {res?.selfCheck && (
        <div className="mt-2 text-sm">
          <p className="text-xs text-muted-foreground">Tick each key point your explanation covers correctly:</p>
          <ul className="mt-1 space-y-1">{res.selfCheck.map((k, i) => <li key={i}><label className="flex gap-2"><input type="checkbox" checked={!!ticks[i]} onChange={(e) => setTicks((t) => ({ ...t, [i]: e.target.checked }))} />{k}</label></li>)}</ul>
          <p className="mt-1 text-xs">{Object.values(ticks).filter(Boolean).length}/{res.selfCheck.length} covered</p>
        </div>
      )}
      {res?.score !== undefined && (
        <div className="mt-2 space-y-1 text-sm">
          <p><b>{Math.round(res.score * 100)}%</b> of key points covered.</p>
          {res.feedback && <Markdown text={res.feedback} />}
          {!!res.missing?.length && <div className="text-warn"><p>Missing:</p><ul className="list-disc pl-5">{res.missing.map((m, i) => <li key={i}><MarkdownInline text={m} /></li>)}</ul></div>}
          {!!res.errors?.length && <div className="text-bad"><p>Errors:</p><ul className="list-disc pl-5">{res.errors.map((m, i) => <li key={i}><MarkdownInline text={m} /></li>)}</ul></div>}
        </div>
      )}
    </div>
  );
}
