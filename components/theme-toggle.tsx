"use client";
import { useEffect, useSyncExternalStore } from "react";
import { Compass, Grid3x3, Moon, NotebookPen, PencilRuler, Presentation, Sparkles, SquareTerminal, StickyNote, Sun, Type, Zap, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { THEMES, THEME_COOKIE, THEME_INFO, currentTheme, saveTheme, type Theme } from "@/lib/theme";

export const THEME_ICONS: Record<Theme, LucideIcon> = {
  dark: Moon, light: Sun, notebook: NotebookPen, graph: Grid3x3, typewriter: Type, blueprint: PencilRuler, chalkboard: Presentation, kraft: StickyNote,
  aurora: Sparkles, terminal: SquareTerminal, comic: Zap, parchment: Compass,
};

function subscribe(onChange: () => void) {
  const mo = new MutationObserver(onChange);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => mo.disconnect();
}

/** The active theme, kept in sync with the classes on <html> (the server snapshot is the default theme). */
export function useTheme(): Theme {
  return useSyncExternalStore(subscribe, currentTheme, () => "dark");
}

export function ThemeToggle() {
  const theme = useTheme();
  useEffect(() => {
    // One-time carry-over: a light-mode choice saved before the theme moved to a cookie.
    try {
      if (!document.cookie.includes(`${THEME_COOKIE}=`) && localStorage.getItem(THEME_COOKIE) === "light") saveTheme("light");
    } catch { /* storage unavailable */ }
  }, []);
  const Icon = THEME_ICONS[theme];
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" aria-label={`Theme: ${THEME_INFO[theme].label}. Change theme`} />}>
        <Icon className="size-4" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44">
        <DropdownMenuRadioGroup
          value={theme}
          onValueChange={(v) => saveTheme(v as Theme)}
        >
          {THEMES.map((t) => {
            const I = THEME_ICONS[t];
            return (
              <DropdownMenuRadioItem key={t} value={t}>
                <I className="size-4" /> {THEME_INFO[t].label}
              </DropdownMenuRadioItem>
            );
          })}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
