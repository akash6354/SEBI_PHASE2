import Link from "next/link";

export const metadata = { title: "Admin" };

/** /admin has no auth by design (SPEC §9.7, §16) — protect it before any public deployment. */
export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="mx-auto w-full max-w-6xl flex-1 px-4 py-4">
      <nav className="mb-4 flex flex-wrap items-center gap-3 border-b pb-3 text-sm">
        <Link href="/dashboard" className="font-semibold">← DryRun</Link>
        <span className="text-muted-foreground">Admin:</span>
        <Link href="/admin" className="hover:underline">Review queue</Link>
        <Link href="/admin/issues" className="hover:underline">Issue reports</Link>
        <Link href="/admin/content" className="hover:underline">Content stats</Link>
        <Link href="/settings#exam" className="hover:underline">Exam config</Link>
      </nav>
      {children}
    </div>
  );
}
