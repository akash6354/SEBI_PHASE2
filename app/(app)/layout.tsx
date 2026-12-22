import { requireUser } from "@/lib/identity";
import { AppHeader } from "@/components/app-header";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const user = await requireUser();
  return (
    <>
      <AppHeader username={user.username} />
      <main className="app-main mx-auto w-full max-w-6xl flex-1 px-4 pt-6 pb-24 md:pb-12">{children}</main>
    </>
  );
}
