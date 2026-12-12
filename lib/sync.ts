import "server-only";
import type { User } from "@/lib/identity";

export type SyncItem = { clientId: string; kind: string; payload: Record<string, unknown>; createdAt: number };

type Handler = (user: User, item: SyncItem) => Promise<void>;
const handlers = new Map<string, Handler>();

/** Feature modules register how to apply their offline-queued items. */
export function registerSyncHandler(kind: string, fn: Handler) {
  handlers.set(kind, fn);
}

export async function applySyncItems(user: User, items: SyncItem[]): Promise<string[]> {
  await import("@/lib/sync-handlers");
  const accepted: string[] = [];
  for (const item of items) {
    const h = handlers.get(item.kind);
    if (!h) { accepted.push(item.clientId); continue; } // unknown kind: drop rather than block the queue
    try {
      await h(user, item);
      accepted.push(item.clientId);
    } catch (e) {
      console.error("sync item failed", item.kind, e);
    }
  }
  return accepted;
}
