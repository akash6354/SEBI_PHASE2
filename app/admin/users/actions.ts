"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { endAdminSession, requireAdmin } from "@/lib/identity";

export type DeleteState = { error?: string };

/**
 * Deletes a user and everything they own: every user table references users(id) ON DELETE CASCADE (attempts,
 * progress, cards, doubts, sessions, writing, mocks, plans, coding submissions); issue reports keep the report
 * but lose the user link. The typed username must match, so a stray click cannot delete anyone.
 */
export async function deleteUserAction(_prev: DeleteState, form: FormData): Promise<DeleteState> {
  await requireAdmin();
  const id = Number(form.get("id"));
  const confirm = String(form.get("confirm") ?? "").trim().toLowerCase();
  const user = Number.isInteger(id) ? await db.query.users.findFirst({ where: eq(schema.users.id, id) }) : undefined;
  if (!user) return { error: "That user no longer exists." };
  if (confirm !== user.username) return { error: `Type "${user.username}" to confirm.` };
  await db.delete(schema.users).where(eq(schema.users.id, id));
  revalidatePath("/admin");
  redirect("/admin?deleted=" + encodeURIComponent(user.username));
}

export async function adminSignOutAction() {
  await endAdminSession();
  redirect("/dashboard");
}
