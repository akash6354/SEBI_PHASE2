import Link from "next/link";

export const dynamic = "force-static";

export default function Offline() {
  return (
    <main className="mx-auto flex max-w-md flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="text-2xl font-semibold">You are offline</h1>
      <p className="text-muted-foreground">
        This page has not been saved for offline use yet. Downloaded topics, lessons and question packs still work, and
        any answers you give offline will sync when you are back online.
      </p>
      <Link href="/offline-packs" className="text-primary underline">Open downloaded packs</Link>
    </main>
  );
}
