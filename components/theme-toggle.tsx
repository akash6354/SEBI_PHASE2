"use client";
import { useEffect } from "react";
import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { THEME_COOKIE, saveTheme } from "@/lib/theme";

export function ThemeToggle() {
  // One-time carry-over: a light-mode choice saved before the theme moved to a cookie.
  useEffect(() => {
    try {
      if (!document.cookie.includes(`${THEME_COOKIE}=`) && localStorage.getItem(THEME_COOKIE) === "light") saveTheme(false);
    } catch { /* storage unavailable */ }
  }, []);
  return (
    <Button
      variant="ghost"
      size="icon-sm"
      aria-label="Switch between light and dark theme"
      onClick={() => saveTheme(!document.documentElement.classList.contains("dark"))}
    >
      <Sun className="hidden size-4 dark:block" />
      <Moon className="size-4 dark:hidden" />
    </Button>
  );
}
