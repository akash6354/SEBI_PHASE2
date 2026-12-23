/**
 * Identity: username only. This is the ONLY module that knows how a user is
 * identified. Features call `getCurrentUser()` / `requireUser()` and never read
 * cookies directly, so real auth can replace this module later.
 */
import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { normalizeUsername } from "@/lib/identity-rules";

export { normalizeUsername, USERNAME_RULE, ADMIN_USERNAME } from "@/lib/identity-rules";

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

/* ---------- admin ----------
 * The admin username (ADMIN_USERNAME) signs in with the password in ADMIN_PASSWORD (.env.local, never in the
 * repo). A correct password sets an httpOnly cookie holding an HMAC of a fixed label keyed by the password, so
 * the cookie cannot be forged without the password and stops working when the password changes. With no
 * ADMIN_PASSWORD set, admin sign-in is disabled. */

export const ADMIN_COOKIE = "dryrun_admin";
const ADMIN_MAX_AGE_S = 60 * 60 * 24 * 30;

function adminToken(): string | null {
  const pw = process.env.ADMIN_PASSWORD;
  return pw ? createHmac("sha256", pw).update("dryrun-admin-v1").digest("hex") : null;
}

const sameText = (a: string, b: string) => timingSafeEqual(createHash("sha256").update(a).digest(), createHash("sha256").update(b).digest());

export function adminConfigured(): boolean {
  return !!process.env.ADMIN_PASSWORD;
}

export function checkAdminPassword(password: string): boolean {
  const pw = process.env.ADMIN_PASSWORD;
  return !!pw && sameText(password, pw);
}

/** Call from a Server Action after checkAdminPassword. */
export async function startAdminSession(): Promise<void> {
  const token = adminToken();
  if (!token) return;
  (await cookies()).set(ADMIN_COOKIE, token, { maxAge: ADMIN_MAX_AGE_S, path: "/", sameSite: "lax", httpOnly: true });
}

export async function endAdminSession(): Promise<void> {
  (await cookies()).delete(ADMIN_COOKIE);
}

export async function isAdmin(): Promise<boolean> {
  const token = adminToken();
  const got = (await cookies()).get(ADMIN_COOKIE)?.value;
  return !!token && !!got && sameText(got, token);
}

/** For admin pages and admin Server Actions: anyone else goes to the sign-in screen. */
export async function requireAdmin(): Promise<void> {
  if (!(await isAdmin())) redirect("/start?admin=1");
}
