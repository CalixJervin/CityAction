import { useEffect, useState, type ReactNode } from "react";
import { databaseEnabled, refreshRemoteTickets } from "@/services/ticketBackend";
export function DataConnection({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(!databaseEnabled);
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    if (!databaseEnabled) return;
    let disposed = false;
    let refreshing = false;
    const refresh = async () => {
      if (refreshing) return;
      refreshing = true;
      try {
        await refreshRemoteTickets();
        if (!disposed) { setReady(true); setError(null); }
      } catch (cause) {
        if (!disposed) setError(cause instanceof Error ? cause.message : "Connection failed.");
      } finally { refreshing = false; }
    };
    void refresh();
    const timer = window.setInterval(() => { if (!document.hidden) void refresh(); }, 15000);
    const onVisible = () => { if (!document.hidden) void refresh(); };
    window.addEventListener("online", onVisible);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      disposed = true; clearInterval(timer);
      window.removeEventListener("online", onVisible);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [retry]);
  if (!ready) return <main className="p-8 text-center" aria-live="polite">
    <p>{error ? "Unable to load reports" : "Loading reports…"}</p>
    {error && <><p>{error}</p><button className="mt-4 rounded bg-emerald-700 px-4 py-2 text-white" onClick={() => setRetry(v => v + 1)}>Retry</button></>}
  </main>;
  return <>
    {(!databaseEnabled || error) && <div role="status" className="fixed bottom-0 left-0 z-[100] max-w-full rounded-tr bg-amber-100 px-3 py-1 text-xs text-amber-950">
      {databaseEnabled ? "Connection lost. Displaying the last loaded reports; updates require a connection." : "Demo mode — reports are stored on this device."}
    </div>}
    {children}
  </>;
}
