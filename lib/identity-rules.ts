/** Pure username rules, shared by client and server (SPEC §2). */
export const USERNAME_RULE = "3–32 characters: letters, digits, _ or -";
const RE = /^[a-z0-9_-]{3,32}$/;

/** Returns the canonical (trimmed, lowercase) username, or null if invalid. */
export function normalizeUsername(raw: string): string | null {
  const u = raw.trim().toLowerCase();
  return RE.test(u) ? u : null;
}
