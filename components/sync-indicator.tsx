"use client";
import { useEffect, useState } from "react";
import { CloudOff, RefreshCw } from "lucide-react";
import { pendingCount, flushQueue, subscribeQueue } from "@/lib/offline/queue";

/** Offline indicator + pending-sync count (SPEC §14). */
export function SyncIndicator() {
  const [online, setOnline] = useState(true);
  const [pending, setPending] = useState(0);

  useEffect(() => {
    const refresh = () => pendingCount().then(setPending).catch(() => {});
    const on = () => { setOnline(true); flushQueue().finally(refresh); };
    const off = () => setOnline(false);
    setOnline(navigator.onLine);
    refresh();
    flushQueue().finally(refresh);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    const unsub = subscribeQueue(refresh);
    const t = setInterval(() => { if (navigator.onLine) flushQueue().finally(refresh); }, 30_000);
    return () => { window.removeEventListener("online", on); window.removeEventListener("offline", off); unsub(); clearInterval(t); };
  }, []);

  if (online && pending === 0) return null;
  return (
    <span className="flex items-center gap-1 rounded-md bg-warn/15 px-2 py-1 text-xs text-warn" role="status">
      {!online ? <CloudOff className="size-3.5" aria-hidden /> : <RefreshCw className="size-3.5" aria-hidden />}
      {!online ? "Offline" : "Syncing"}{pending > 0 ? ` · ${pending} pending` : ""}
    </span>
  );
}
