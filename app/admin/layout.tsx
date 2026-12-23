import Link from "next/link";
import { requireAdmin } from "@/lib/identity";
import { adminSignOutAction } from "./users/actions";

export const metadata = { title: "Admin" };

/** /admin needs the admin session (username akashpandey + ADMIN_PASSWORD). Every page and admin action checks it
 * again too, because a layout does not re-run on every navigation. */
export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  await requireAdmin();
  return (
    <div className="mx-auto w-full max-w-6xl flex-1 px-4 py-4">
      <nav className="mb-4 flex flex-wrap items-center gap-3 border-b pb-3 text-sm">
        <Link href="/dashboard" className="font-semibold">← DryRun</Link>
        <span className="text-muted-foreground">Admin:</span>
        <Link href="/admin" className="hover:underline">Users</Link>
        <Link href="/admin/review" className="hover:underline">Review queue</Link>
        <Link href="/admin/issues" className="hover:underline">Issue reports</Link>
        <Link href="/admin/content" className="hover:underline">Content stats</Link>
        <Link href="/settings#exam" className="hover:underline">Exam config</Link>
        <form action={adminSignOutAction} className="ml-auto">
          <button className="text-muted-foreground hover:text-foreground hover:underline">Leave admin</button>
        </form>
      </nav>
      {children}
    </div>
  );
}
