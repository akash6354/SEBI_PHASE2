"use client";
import { useState } from "react";
import dynamic from "next/dynamic";
import { Button } from "@/components/ui/button";
import type { ServedQuestion } from "@/lib/learner/session";

const CodeEditor = dynamic(() => import("@/components/code-editor").then((m) => m.CodeEditor), {
  ssr: false,
  loading: () => <div className="h-48 animate-pulse rounded bg-muted" />,
});

type RunOut = { outcome: string; stdout: string; stderr: string; compileOutput: string; wallMs: number };

/** "Run it yourself": edit the question's code and run it in Piston (needs internet). */
export function RunPanel({ question }: { question: ServedQuestion }) {
  const [code, setCode] = useState(question.code ?? "");
  const [stdin, setStdin] = useState("");
  const [out, setOut] = useState<RunOut | null>(null);
  const [busy, setBusy] = useState(false);
  const online = typeof navigator === "undefined" ? true : navigator.onLine;
  const blank = code.includes("________");
  return (
    <div className="space-y-2 rounded-xl border p-3">
      <p className="text-xs text-muted-foreground">
        Change the code and run it.
        {question.type === "compute" && " Only the function is shown: add a main / print call to try it."}
        {blank && " Fill in the blank first."}
      </p>
      <CodeEditor value={code} onChange={setCode} lang={question.language ?? "python"} />
      <details className="text-xs">
        <summary className="cursor-pointer text-muted-foreground">stdin</summary>
        <textarea className="mt-1 w-full rounded border bg-background p-2 font-mono" rows={3} value={stdin} onChange={(e) => setStdin(e.target.value)} />
      </details>
      <div className="flex items-center gap-2">
        <Button
          size="sm"
          disabled={busy || !online}
          onClick={async () => {
            setBusy(true);
            try {
              const r = await fetch("/api/run", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ lang: question.language, code, stdin }) });
              setOut((await r.json()) as RunOut);
            } finally {
              setBusy(false);
            }
          }}
        >
          {busy ? "Running…" : "Run"}
        </Button>
        <Button size="sm" variant="ghost" onClick={() => setCode(question.code ?? "")}>Reset</Button>
        {!online && <span className="text-xs text-warn">Needs internet</span>}
      </div>
      {out && (
        <div className="space-y-1 text-xs">
          <p>
            <span className="rounded bg-muted px-1.5 py-0.5 font-mono">{out.outcome}</span> <span className="text-muted-foreground">{out.wallMs} ms</span>
          </p>
          {out.outcome === "compile_error" && out.compileOutput && <pre className="max-h-48 overflow-auto rounded bg-bad/10 p-2 font-mono">{out.compileOutput}</pre>}
          <pre className="max-h-64 overflow-auto rounded bg-muted p-2 font-mono">{out.stdout || "(no output)"}</pre>
          {out.stderr && <pre className="max-h-48 overflow-auto rounded bg-bad/10 p-2 font-mono">{out.stderr}</pre>}
        </div>
      )}
    </div>
  );
}
