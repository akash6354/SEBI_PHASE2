"use server";
import { revalidatePath } from "next/cache";
import { and, eq, inArray } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { requireAdmin } from "@/lib/identity";
import { invalidateQuestionCache } from "@/lib/learner/question-cache";

/** Resolve an issue report: approve (show the question again), reject (keep it out), or mark edited. */
export async function resolveIssueAction(form: FormData) {
  await requireAdmin();
  const id = Number(form.get("id"));
  const decision = String(form.get("decision")) as "approved" | "rejected" | "edited";
  const issue = await db.query.issueReports.findFirst({ where: eq(schema.issueReports.id, id) });
  if (!issue) return;
  await db.update(schema.issueReports).set({ status: decision }).where(eq(schema.issueReports.id, id));
  const q = await db.query.questions.findFirst({ where: eq(schema.questions.id, issue.questionId) });
  if (!q) return;
  // Approve or "edited" (after fixing the content file and re-verifying) puts the group back into practice;
  // reject keeps it hidden. Other open reports on the same group keep it hidden.
  const open = await db.select({ id: schema.issueReports.id }).from(schema.issueReports)
    .innerJoin(schema.questions, eq(schema.issueReports.questionId, schema.questions.id))
    .where(and(eq(schema.questions.groupId, q.groupId), eq(schema.issueReports.status, "open")));
  if (open.length === 0) {
    const status = decision === "rejected" ? "hidden" : "active";
    const ids = (await db.select({ id: schema.questions.id }).from(schema.questions).where(eq(schema.questions.groupId, q.groupId))).map((r) => r.id);
    await db.update(schema.questions).set({ status }).where(inArray(schema.questions.id, ids));
    invalidateQuestionCache();
  }
  revalidatePath("/admin/issues");
  revalidatePath("/admin/review");
}

export async function setQuestionStatusAction(form: FormData) {
  await requireAdmin();
  const groupId = String(form.get("groupId"));
  const status = String(form.get("status"));
  if (!["active", "hidden", "review"].includes(status)) return;
  await db.update(schema.questions).set({ status }).where(eq(schema.questions.groupId, groupId));
  invalidateQuestionCache();
  revalidatePath("/admin/review");
}
