"use server";
import { redirect } from "next/navigation";
import { findOrCreateUser, normalizeUsername, startSession, USERNAME_RULE } from "@/lib/identity";

export type StartState = { error?: string };

export async function startAction(_prev: StartState, form: FormData): Promise<StartState> {
  const username = normalizeUsername(String(form.get("username") ?? ""));
  if (!username) return { error: `Username must be ${USERNAME_RULE}.` };
  await findOrCreateUser(username);
  await startSession(username);
  redirect("/dashboard");
}
