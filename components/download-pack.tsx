"use client";
import { useState } from "react";
import { Download, Check } from "lucide-react";
import { offlineDb } from "@/lib/offline/db";

/** "Download for offline": stores a question pack in IndexedDB and warms the service-worker cache for its lessons. */
export function DownloadPack({ node, track, label = "Download for offline" }: { node?: string; track?: string; label?: string }) {
  const [state, setState] = useState<"idle" | "busy" | "done" | "error">("idle");
  const [n, setN] = useState(0);
  return (
    <button
      className="inline-flex items-center gap-1 text-xs text-muted-foreground underline disabled:no-underline"
      disabled={state === "busy"}
      onClick={async () => {
        setState("busy");
        try {
          const r = await fetch(`/api/content/pack?${node ? `node=${encodeURIComponent(node)}` : `track=${encodeURIComponent(track!)}`}`);
          if (!r.ok) throw new Error(String(r.status));
          const pack = (await r.json()) as { id: string; label: string; nodeIds: string[]; pages: string[]; questions: { id: string; nodeIds: string[] }[] };
          const db = offlineDb();
          await db.questions.bulkPut(pack.questions.map((q) => ({ id: q.id, nodeIds: q.nodeIds, data: q as unknown as Record<string, unknown> })));
          await db.packs.put({ id: pack.id, label: pack.label, nodeIds: pack.nodeIds, questionCount: pack.questions.length, savedAt: Date.now() });
          // Lesson pages are cached by the service worker's runtime cache when fetched (production builds).
          await Promise.allSettled(pack.pages.map((p) => fetch(p, { credentials: "include" })));
          setN(pack.questions.length);
          setState("done");
        } catch {
          setState("error");
        }
      }}
    >
      {state === "done" ? <Check className="size-3.5 text-ok" /> : <Download className="size-3.5" />}
      {state === "busy" ? "Downloading…" : state === "done" ? `Saved ${n} questions offline` : state === "error" ? "Download failed (retry)" : label}
    </button>
  );
}
