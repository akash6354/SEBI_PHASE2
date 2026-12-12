/**
 * Identity: username only. This is the ONLY module that knows how a user is
 * identified. Features call `getCurrentUser()` / `requireUser()` and never read
 * cookies directly, so real auth can replace this module later.
 */
import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { normalizeUsername } from "@/lib/identity-rules";

export { normalizeUsername, USERNAME_RULE } from "@/lib/identity-rules";

export const USER_COOKIE = "dryrun_user";
const TEN_YEARS_S = 60 * 60 * 24 * 365 * 10;

export type User = typeof schema.users.$inferSelect;

/** Create the user if new, otherwise load it. */
export async function findOrCreateUser(rawUsername: string): Promise<User> {
  const username = normalizeUsername(rawUsername);
  if (!username) throw new Error("Invalid username");
  const existing = await db.query.users.findFirst({ where: eq(schema.users.username, username) });
  if (existing) return existing;
  const [created] = await db
    .insert(schema.users)
    .values({ username })
    .onConflictDoNothing({ target: schema.users.username })
    .returning();
  if (created) return created;
  // Lost a race with another device creating the same user: load it.
  const again = await db.query.users.findFirst({ where: eq(schema.users.username, username) });
  if (!again) throw new Error("Could not create user");
  return again;
}

/** Sets the never-expiring session cookie. Call from a Server Action or Route Handler. */
export async function startSession(username: string): Promise<void> {
  const jar = await cookies();
  jar.set(USER_COOKIE, username, {
    maxAge: TEN_YEARS_S,
    path: "/",
    sameSite: "lax",
    httpOnly: false, // the client mirrors it in localStorage; no security requirement (SPEC §1)
  });
}

export async function endSession(): Promise<void> {
  const jar = await cookies();
  jar.delete(USER_COOKIE);
}

export async function getCurrentUser(): Promise<User | null> {
  const jar = await cookies();
  const raw = jar.get(USER_COOKIE)?.value;
  const username = raw ? normalizeUsername(decodeURIComponent(raw)) : null;
  if (!username) return null;
  // A valid cookie for a user that no longer exists (e.g. fresh DB) recreates it.
  return findOrCreateUser(username);
}

/** For pages: redirects to the username screen when there is no session. */
export async function requireUser(): Promise<User> {
  const user = await getCurrentUser();
  if (!user) redirect("/start");
  return user;
}

/** For route handlers: returns null (caller responds 401) instead of redirecting. */
export async function apiUser(): Promise<User | null> {
  return getCurrentUser();
}
