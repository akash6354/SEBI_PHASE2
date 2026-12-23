/**
 * Themes (dark is the default). The choice is stored in a long-lived cookie so the server renders <html>
 * with the right classes: no inline script, no flash. localStorage keeps a mirror for older clients.
 *
 * Dark and Light are the plain app themes. The three paper themes are light-based and add a `theme-paper`
 * class plus their own class; their look (paper texture, fonts, ink colours) lives in app/globals.css.
 */
export const THEME_COOKIE = "dryrun_theme";

export const THEMES = ["dark", "light", "notebook", "graph", "typewriter", "blueprint", "chalkboard", "kraft", "aurora", "terminal", "comic", "parchment"] as const;
export type Theme = (typeof THEMES)[number];

export const THEME_INFO: Record<Theme, { label: string; description: string; dark: boolean; paper: boolean; color: string }> = {
  dark: { label: "Dark", description: "Near-black panels, easy on the eyes at night.", dark: true, paper: false, color: "#1a1a1a" },
  light: { label: "Light", description: "Clean white panels on a pale grey page.", dark: false, paper: false, color: "#f7f8fa" },
  notebook: { label: "Notebook", description: "Ruled pages, a red margin, handwritten headings in ballpoint blue.", dark: false, paper: true, color: "#fbf7ea" },
  graph: { label: "Graph pad", description: "An engineering grid sheet with architect's lettering and drafting green.", dark: false, paper: true, color: "#f3f7f1" },
  typewriter: { label: "Typewriter", description: "Aged paper, typed text and a red ribbon.", dark: false, paper: true, color: "#efe5cf" },
  blueprint: { label: "Blueprint", description: "Deep navy drafting paper, a white grid and architect's lettering.", dark: true, paper: true, color: "#123a6b" },
  chalkboard: { label: "Chalkboard", description: "A green slate, chalk handwriting and a little chalk dust.", dark: true, paper: true, color: "#22382f" },
  kraft: { label: "Kraft", description: "Brown kraft paper with sticky notes in marker.", dark: false, paper: true, color: "#c9a77c" },
  aurora: { label: "Aurora", description: "Northern lights drifting across a night sky, with frosted-glass panels.", dark: true, paper: true, color: "#070b1f" },
  terminal: { label: "Terminal", description: "A retro CRT console: phosphor green, scanlines and a blinking cursor.", dark: true, paper: true, color: "#040904" },
  comic: { label: "Comic", description: "Pop-art halftones, bold ink outlines and comic lettering.", dark: false, paper: true, color: "#ffd93b" },
  parchment: { label: "Explorer's Map", description: "Aged parchment, burnt edges, a compass rose and old print.", dark: false, paper: true, color: "#e7d3a6" },
};

export function parseTheme(cookieValue: string | undefined): Theme {
  return (THEMES as readonly string[]).includes(cookieValue ?? "") ? (cookieValue as Theme) : "dark";
}

/** Classes the <html> element carries for a theme. */
export function themeClasses(theme: Theme): string[] {
  const info = THEME_INFO[theme];
  // Dark paper themes also carry "dark" so dark: utilities, code highlighting and the editor follow them.
  return [...(info.dark ? ["dark"] : []), ...(info.paper ? ["theme-paper", `theme-${theme}`] : [])];
}

/** Client only: the theme the page is showing now. */
export function currentTheme(): Theme {
  const cl = document.documentElement.classList;
  return THEMES.find((t) => cl.contains(`theme-${t}`)) ?? (cl.contains("dark") ? "dark" : "light");
}

/** Client only: apply and persist a theme choice. */
export function saveTheme(theme: Theme) {
  const cl = document.documentElement.classList;
  cl.remove("dark", "theme-paper", ...THEMES.map((t) => `theme-${t}`));
  cl.add(...themeClasses(theme));
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", THEME_INFO[theme].color);
  document.cookie = `${THEME_COOKIE}=${theme}; path=/; max-age=315360000; samesite=lax`;
  try { localStorage.setItem(THEME_COOKIE, theme); } catch { /* storage unavailable */ }
}
