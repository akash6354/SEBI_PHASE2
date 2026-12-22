"use client";
import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { JudgeResult } from "@/lib/coding/judge";

const CodeEditor = dynamic(() => import("@/components/code-editor").then((m) => m.CodeEditor), {
  ssr: false,
  loading: () => <div className="h-96 animate-pulse rounded bg-muted" />,
});

const TEMPLATES: Record<string, string> = {
  python: "import sys\n\ndef main():\n    data = sys.stdin.read().split()\n    \n\nmain()\n",
  c: "#include <stdio.h>\n\nint main(void) {\n    \n    return 0;\n}\n",
  cpp: "#include <bits/stdc++.h>\nusing namespace std;\n\nint main() {\n    ios::sync_with_stdio(false);\n    cin.tie(nullptr);\n    \n    return 0;\n}\n",
  java: "import java.util.*;\nimport java.io.*;\n\npublic class Main {\n    public static void main(String[] args) throws IOException {\n        BufferedReader br = new BufferedReader(new InputStreamReader(System.in));\n        \n    }\n}\n",
};

type Problem = {
  id: string; title: string; difficulty: string; statement: string; constraints: string;
  samples: { input: string; output: string; explanation?: string }[]; starter: Record<string, string>; timeLimitMs: number; hidden: number;
};

/** `exam`: rendered inside the exam hall (no app links, light editor, result callback). */
export function CodingWorkspace({ problem, mockId, defaultLang, exam, onVerdict }: { problem: Problem; mockId: string | null; defaultLang: string; exam?: boolean; onVerdict?: (problemId: string, verdict: string) => void }) {
  const [lang, setLang] = useState(defaultLang);
  const key = `code:${problem.id}:${lang}`;
  const [code, setCode] = useState("");
  const [res, setRes] = useState<(JudgeResult & { kind: string }) | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    let saved: string | null = null;
    try { saved = localStorage.getItem(key); } catch { /* storage unavailable */ }
    setCode(saved ?? problem.starter[lang] ?? TEMPLATES[lang]);
  }, [key, lang, problem.starter]);
  useEffect(() => {
    try { if (code) localStorage.setItem(key, code); } catch { /* storage unavailable */ }
  }, [code, key]);

  const go = async (action: "run" | "submit") => {
    setBusy(action);
    setRes(null);
    try {
      const r = await fetch("/api/coding", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action, problemId: problem.id, lang, code, mockId }) });
      const j = await r.json();
      setRes({ ...j, kind: action });
      if (action === "submit" && j.verdict) onVerdict?.(problem.id, j.verdict);
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="space-y-3">
        {!exam && <Link href={mockId ? `/coding/mock/${mockId}` : "/coding"} className="text-sm text-muted-foreground hover:underline">← {mockId ? "Coding mock" : "Coding mode"}</Link>}
        <h1 className="text-xl font-semibold">{problem.title} <span className="rounded-full bg-muted px-2 text-xs font-normal">{problem.difficulty}</span></h1>
        <p className="whitespace-pre-wrap text-sm leading-7">{problem.statement}</p>
        <p className="text-sm"><b>Constraints:</b> {problem.constraints} · time limit {problem.timeLimitMs / 1000}s · {problem.hidden} hidden tests</p>
        {problem.samples.map((s, i) => (
          <div key={i} className="grid gap-2 text-xs sm:grid-cols-2">
            <div><p className="text-muted-foreground">Sample input {i + 1}</p><pre className="rounded bg-muted p-2 font-mono">{s.input}</pre></div>
            <div><p className="text-muted-foreground">Sample output {i + 1}</p><pre className="rounded bg-muted p-2 font-mono">{s.output}</pre></div>
            {s.explanation && <p className="text-muted-foreground sm:col-span-2">{s.explanation}</p>}
          </div>
        ))}
      </div>
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <select value={lang} onChange={(e) => setLang(e.target.value)} className="rounded border bg-background px-2 py-1 text-sm" aria-label="Language">
            <option value="python">Python 3.12</option>
            <option value="cpp">C++17 (g++ 10)</option>
            <option value="c">C11 (gcc 10)</option>
            <option value="java">Java 15</option>
          </select>
          <Button size="sm" variant="outline" disabled={!!busy} onClick={() => go("run")}>{busy === "run" ? "Running…" : "Run samples"}</Button>
          <Button size="sm" disabled={!!busy} onClick={() => go("submit")}>{busy === "submit" ? "Judging…" : "Submit"}</Button>
        </div>
        <CodeEditor value={code} onChange={setCode} lang={lang} height={exam ? "calc(100dvh - 15rem)" : "420px"} theme={exam ? "light" : undefined} />
        {res && (
          <div className="space-y-1 rounded-xl border p-3 text-sm">
            <p className={cn("font-semibold", res.verdict === "Accepted" ? "text-ok" : "text-bad")}>
              {res.verdict} <span className="font-normal text-muted-foreground">· {res.passed}/{res.total} {res.kind === "run" ? "samples" : "tests"} passed · max {res.maxMs} ms</span>
            </p>
            {res.failedTest && <p className="text-xs text-muted-foreground">First failing test: #{res.failedTest}</p>}
            {res.sample && (
              <div className="grid gap-2 text-xs sm:grid-cols-2">
                <div><p>Expected</p><pre className="rounded bg-muted p-2">{res.sample.expected}</pre></div>
                <div><p>Got</p><pre className="rounded bg-muted p-2">{res.sample.got}</pre></div>
              </div>
            )}
            {res.detail && <pre className="max-h-48 overflow-auto rounded bg-bad/10 p-2 text-xs">{res.detail}</pre>}
          </div>
        )}
      </div>
    </div>
  );
}
