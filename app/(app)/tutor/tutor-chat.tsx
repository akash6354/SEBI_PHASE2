"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { Markdown } from "@/components/markdown";

type Msg = { role: "user" | "assistant"; content: string };

export function TutorChat(props: { questionId?: string; doubtId?: number; nodeId?: string; sectionId?: string; initial: Msg[] }) {
  const [msgs, setMsgs] = useState<Msg[]>(props.initial);
  const [text, setText] = useState(props.initial.length ? "" : "Why is my answer wrong, and what should I check next time?");
  const [busy, setBusy] = useState(false);
  const send = async () => {
    if (!text.trim() || !navigator.onLine) return;
    const next: Msg[] = [...msgs, { role: "user", content: text.trim() }];
    setMsgs([...next, { role: "assistant", content: "" }]);
    setText("");
    setBusy(true);
    try {
      const r = await fetch("/api/tutor", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...props, initial: undefined, messages: next }) });
      if (!r.ok || !r.body) throw new Error((await r.json().catch(() => ({}))).error ?? `HTTP ${r.status}`);
      const reader = r.body.getReader();
      const dec = new TextDecoder();
      let acc = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        acc += dec.decode(value, { stream: true });
        setMsgs([...next, { role: "assistant", content: acc }]);
      }
    } catch (e) {
      setMsgs([...next, { role: "assistant", content: `(${e instanceof Error ? e.message : e})` }]);
    } finally { setBusy(false); }
  };
  return (
    <div className="space-y-3">
      <div className="space-y-2">{msgs.map((m, i) => <div key={i} className={cn("rounded-xl p-3 text-sm", m.role === "user" ? "ml-10 whitespace-pre-wrap bg-primary/10" : "mr-10 border")}>{m.role === "assistant" && m.content ? <Markdown text={m.content} /> : m.content || "…"}</div>)}</div>
      <Textarea value={text} onChange={(e) => setText(e.target.value)} rows={3} placeholder="Ask about this question or section" />
      <div className="flex items-center gap-2"><Button disabled={busy || !text.trim()} onClick={send}>{busy ? "Thinking…" : "Ask"}</Button>{props.doubtId && <span className="text-xs text-muted-foreground">Saved to this doubt&apos;s notes.</span>}{typeof navigator !== "undefined" && !navigator.onLine && <span className="text-xs text-warn">Needs internet</span>}</div>
    </div>
  );
}
