import "server-only";
import { registerSyncHandler } from "@/lib/sync";
import { submitAttempt, markLessonProgress, updateDoubt } from "@/lib/learner/actions";
import type { AttemptInput } from "@/lib/learner/record";
import { saveDraft } from "@/lib/writing/service";

// Offline-queued items replay through the same code paths as online requests. Attempts dedupe on clientId.
registerSyncHandler("attempt", async (user, item) => {
  await submitAttempt(user, { ...(item.payload as unknown as AttemptInput), clientId: item.clientId, createdAt: item.createdAt });
});
registerSyncHandler("lesson_progress", async (user, item) => {
  const p = item.payload as { nodeId: string; sectionId?: string; exampleId?: string };
  await markLessonProgress(user, p.nodeId, p);
});
registerSyncHandler("note", async (user, item) => {
  const p = item.payload as { doubtId: number; notes?: string; userReason?: string | null };
  await updateDoubt(user, p.doubtId, p);
});
registerSyncHandler("writing_draft", async (user, item) => {
  const p = item.payload as { taskId: string; text: string };
  await saveDraft(user, p.taskId, p.text, item.clientId);
});
