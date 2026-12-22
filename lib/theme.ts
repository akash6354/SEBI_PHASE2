/**
 * Theme preference (dark is the default). Stored in a long-lived cookie so the server renders <html>
 * with the right class: no inline script, no flash. localStorage keeps a mirror for older clients.
 */
export const THEME_COOKIE = "dryrun_theme";

export function isDarkTheme(cookieValue: string | undefined): boolean {
  return cookieValue !== "light";
}

/** Client only: apply and persist a theme choice. */
export function saveTheme(dark: boolean) {
  document.documentElement.classList.toggle("dark", dark);
  document.cookie = `${THEME_COOKIE}=${dark ? "dark" : "light"}; path=/; max-age=315360000; samesite=lax`;
  try { localStorage.setItem(THEME_COOKIE, dark ? "dark" : "light"); } catch { /* storage unavailable */ }
}
