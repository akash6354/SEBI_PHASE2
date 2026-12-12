"use client";
import { offlineDb, type QueueItem } from "./db";

const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

export function subscribeQueue(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function newClientId(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export async function pendingCount(): Promise<number> {
  if (typeof indexedDB === "undefined") return 0;
  return offlineDb().queue.count();
}

/** Put an item on the sync queue and try to flush right away. */
export async function enqueue(kind: QueueItem["kind"], payload: Record<string, unknown>, clientId = newClientId()) {
  await offlineDb().queue.put({ clientId, kind, payload, createdAt: Date.now(), tries: 0 });
  notify();
  void flushQueue();
  return clientId;
}

let flushing: Promise<void> | null = null;

/** Sends queued items to /api/sync. The server dedupes on clientId, so resending is safe. */
export function flushQueue(): Promise<void> {
  if (flushing) return flushing;
  flushing = (async () => {
    try {
      if (typeof indexedDB === "undefined" || !navigator.onLine) return;
      const db = offlineDb();
      for (;;) {
        const batch = await db.queue.orderBy("createdAt").limit(50).toArray();
        if (batch.length === 0) break;
        const res = await fetch("/api/sync", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ items: batch.map(({ clientId, kind, payload, createdAt }) => ({ clientId, kind, payload, createdAt })) }),
        });
        if (!res.ok) {
          await db.queue.bulkPut(batch.map((b) => ({ ...b, tries: b.tries + 1 })));
          break;
        }
        const { accepted } = (await res.json()) as { accepted: string[] };
        await db.queue.bulkDelete(accepted);
        notify();
        if (accepted.length === 0) break;
      }
    } catch {
      // offline or server down: keep items for the next attempt
    } finally {
      flushing = null;
    }
  })();
  return flushing;
}
