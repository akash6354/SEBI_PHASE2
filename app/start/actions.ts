"use server";
import { redirect } from "next/navigation";
import {
  ADMIN_USERNAME, adminConfigured, checkAdminPassword, findOrCreateUser, normalizeUsername, startAdminSession, startSession, USERNAME_RULE,
} from "@/lib/identity";

export type StartState = { error?: string; needPassword?: boolean; username?: string };

export async function startAction(_prev: StartState, form: FormData): Promise<StartState> {
  const username = normalizeUsername(String(form.get("username") ?? ""));
  if (!username) return { error: `Username must be ${USERNAME_RULE}.` };
  if (username === ADMIN_USERNAME) {
    // The admin account is the only one with a password; it opens the admin panel.
    if (!adminConfigured()) return { username, error: "Admin sign-in is not set up: add ADMIN_PASSWORD to .env.local." };
    const password = String(form.get("password") ?? "");
    if (!password) return { username, needPassword: true };
    if (!checkAdminPassword(password)) return { username, needPassword: true, error: "Wrong password." };
    await findOrCreateUser(username);
    await startSession(username);
    await startAdminSession();
    redirect("/admin");
  }
  await findOrCreateUser(username);
  await startSession(username);
  redirect("/dashboard");
}
