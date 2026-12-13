import { OfflinePractice } from "./offline-practice";

export const dynamic = "force-static";
export const metadata = { title: "Offline practice" };

/** Static page (precached by the service worker): practises downloaded packs from IndexedDB with no network. */
export default function OfflinePacksPage() {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 space-y-4 p-4">
      <h1 className="text-2xl font-semibold">Offline practice</h1>
      <p className="text-sm text-muted-foreground">Practise topics you downloaded. Answers are saved on this device and sync automatically when you are back online (wrong answers then reach your Doubts).</p>
      <OfflinePractice />
    </main>
  );
}
