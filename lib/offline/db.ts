"use client";
import Dexie, { type EntityTable } from "dexie";

export type QueueItem = {
  clientId: string;
  kind: "attempt" | "note" | "writing_draft" | "lesson_progress";
  payload: Record<string, unknown>;
  createdAt: number;
  tries: number;
};

export type PackQuestion = { id: string; nodeIds: string[]; data: Record<string, unknown> };
export type PackLesson = { nodeId: string; title: string; html: string; savedAt: number };
export type PackMeta = { id: string; label: string; nodeIds: string[]; questionCount: number; savedAt: number };

class OfflineDb extends Dexie {
  queue!: EntityTable<QueueItem, "clientId">;
  questions!: EntityTable<PackQuestion, "id">;
  lessons!: EntityTable<PackLesson, "nodeId">;
  packs!: EntityTable<PackMeta, "id">;
  constructor() {
    super("dryrun");
    this.version(1).stores({
      queue: "clientId, kind, createdAt",
      questions: "id, *nodeIds",
      lessons: "nodeId",
      packs: "id",
    });
  }
}

let _db: OfflineDb | null = null;
export function offlineDb(): OfflineDb {
  if (!_db) _db = new OfflineDb();
  return _db;
}
