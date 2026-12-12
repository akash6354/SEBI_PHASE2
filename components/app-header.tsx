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
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/syllabus", label: "Syllabus", icon: Map },
  { href: "/practice", label: "Practice", icon: Dumbbell },
  { href: "/doubts", label: "Doubts", icon: CircleHelp },
  { href: "/writing", label: "Writing", icon: PenLine },
  { href: "/mock", label: "Mocks", icon: Timer },
  { href: "/revision", label: "Revision", icon: BookOpen },
  { href: "/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/settings", label: "Settings", icon: Settings },
] as const;

const MOBILE = ["/dashboard", "/syllabus", "/practice", "/doubts", "/settings"];

export function AppHeader({ username }: { username: string }) {
  const path = usePathname();
  useEffect(() => {
    try { localStorage.setItem("dryrun_username", username); } catch {}
  }, [username]);

  const active = (href: string) => path === href || path.startsWith(href + "/");

  return (
    <>
      <header className="sticky top-0 z-30 border-b bg-background/85 backdrop-blur no-print">
        <div className="mx-auto flex h-12 max-w-6xl items-center gap-3 px-4">
          <Link href="/dashboard" className="flex items-center gap-1.5 font-semibold tracking-tight">
            <span aria-hidden className="inline-block size-0 border-y-[6px] border-l-[10px] border-y-transparent border-l-primary" />
            DryRun
          </Link>
          <nav className="hidden items-center gap-0.5 md:flex" aria-label="Main">
            {NAV.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                className={cn(
                  "rounded-md px-2 py-1 text-sm text-muted-foreground hover:bg-muted hover:text-foreground",
                  active(n.href) && "bg-muted text-foreground",
                )}
              >
                {n.label}
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <SyncIndicator />
            <ThemeToggle />
            <Link href="/settings" className="max-w-28 truncate rounded-md bg-muted px-2 py-1 font-mono text-xs" title="Current user">
              {username}
            </Link>
          </div>
        </div>
      </header>
      <nav aria-label="Mobile" className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden no-print">
        {NAV.filter((n) => MOBILE.includes(n.href)).map((n) => (
          <Link key={n.href} href={n.href} className={cn("flex flex-col items-center gap-0.5 py-2 text-[11px] text-muted-foreground", active(n.href) && "text-primary")}>
            <n.icon className="size-5" aria-hidden />
            {n.label}
          </Link>
        ))}
      </nav>
    </>
  );
}
