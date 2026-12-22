"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "@/components/theme-toggle";
import { SyncIndicator } from "@/components/sync-indicator";
import {
  LayoutDashboard, Map, CircleHelp, Dumbbell, PenLine, Timer, BookOpen, BarChart3, Settings,
} from "lucide-react";

export const NAV = [
  { href: "/dashboard", label: "Today", icon: LayoutDashboard },
  { href: "/syllabus", label: "Syllabus", icon: Map },
  { href: "/practice", label: "Practice", icon: Dumbbell },
  { href: "/revision", label: "Revision", icon: BookOpen },
  { href: "/doubts", label: "Doubts", icon: CircleHelp },
  { href: "/writing", label: "Writing", icon: PenLine },
  { href: "/mock", label: "Mocks", icon: Timer },
  { href: "/analytics", label: "Progress", icon: BarChart3 },
  { href: "/settings", label: "Settings", icon: Settings },
] as const;

const MOBILE = ["/dashboard", "/syllabus", "/practice", "/revision", "/mock"];

export function AppHeader({ username }: { username: string }) {
  const path = usePathname();
  useEffect(() => {
    try { localStorage.setItem("dryrun_username", username); } catch {}
  }, [username]);

  const active = (href: string) => path === href || path.startsWith(href + "/");

  return (
    <>
      <header className="sticky top-0 z-30 border-b bg-background/90 backdrop-blur no-print">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-4 px-4">
          <Link href="/dashboard" className="flex items-center gap-2 font-semibold tracking-tight" aria-label="DryRun, today">
            <span aria-hidden className="grid size-7 place-items-center rounded-md bg-primary text-primary-foreground">
              <svg viewBox="0 0 16 16" className="size-3.5" fill="currentColor"><path d="M4 2.5v11l9-5.5z" /></svg>
            </span>
            <span className="font-serif text-lg">DryRun</span>
          </Link>
          <nav className="hidden h-full items-stretch md:flex" aria-label="Main">
            {NAV.filter((n) => n.href !== "/settings").map((n) => (
              <Link
                key={n.href}
                href={n.href}
                aria-current={active(n.href) ? "page" : undefined}
                className={cn(
                  "relative flex items-center px-2.5 text-sm text-muted-foreground transition-colors hover:text-foreground",
                  active(n.href) && "text-foreground after:absolute after:inset-x-2.5 after:bottom-0 after:h-0.5 after:rounded-full after:bg-primary",
                )}
              >
                {n.label}
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-1.5">
            <SyncIndicator />
            <ThemeToggle />
            <Link href="/settings" aria-label="Settings" className={cn("grid size-8 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground", active("/settings") && "text-foreground")}>
              <Settings className="size-4" />
            </Link>
            <span className="hidden max-w-32 truncate rounded-md border px-2 py-1 text-xs text-muted-foreground sm:inline" title="Signed in as">{username}</span>
          </div>
        </div>
      </header>
      <nav aria-label="Mobile" className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden no-print">
        {NAV.filter((n) => MOBILE.includes(n.href)).map((n) => (
          <Link key={n.href} href={n.href} aria-current={active(n.href) ? "page" : undefined} className={cn("flex flex-col items-center gap-0.5 py-2 text-[11px] text-muted-foreground", active(n.href) && "text-primary")}>
            <n.icon className="size-5" aria-hidden />
            {n.label}
          </Link>
        ))}
      </nav>
    </>
  );
}
