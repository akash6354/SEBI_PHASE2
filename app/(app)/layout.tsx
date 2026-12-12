import { requireUser } from "@/lib/identity";
import { AppHeader } from "@/components/app-header";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const user = await requireUser();
  return (
    <>
      <AppHeader username={user.username} />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-4 pb-24 md:pb-10">{children}</main>
    </>
  );
}
