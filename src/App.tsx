import { useCallback, useEffect, useMemo, useState } from "react";
import { Camera, Download, MapPin, Share, WifiOff } from "lucide-react";
import { HomeTab } from "@/components/HomeTab";
import { ReportsTab } from "@/components/ReportsTab";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Toaster } from "@/components/ui/sonner";
import { useDeviceId } from "@/hooks/useDeviceId";
import { useNetworkStatus } from "@/hooks/useNetworkStatus";
import { usePwaInstall } from "@/hooks/usePwaInstall";
import { t } from "@/i18n/translations";
import { cn } from "@/lib/utils";
import { ticketService } from "@/services/ticketService";
import type { LanguageCode } from "@/types/civic";

type AppTab = "home" | "reports";

const LANG_STORAGE_KEY = "tuguegarao_civic_lang_v1";

export function App() {
  const deviceId = useDeviceId();
  const isOnline = useNetworkStatus();
  const { canShowInstallButton, triggerInstall } = usePwaInstall();

  const [activeTab, setActiveTab] = useState<AppTab>("home");
  const [lang, setLang] = useState<LanguageCode>(() => {
    try {
      const saved = localStorage.getItem(LANG_STORAGE_KEY);
      return saved === "fil" ? "fil" : "en";
    } catch {
      return "en";
    }
  });
  const [ticketsVersion, setTicketsVersion] = useState(0);
  const [trackedTicketId, setTrackedTicketId] = useState<string | null>(null);
  const [iosInstallDialogOpen, setIosInstallDialogOpen] = useState(false);

  const copy = t(lang);

  const visibleTickets = useMemo(() => {
    void ticketsVersion;
    return ticketService.listVisibleMapTickets(deviceId);
  }, [deviceId, ticketsVersion]);

  const hasPendingVerification = useMemo(
    () =>
      visibleTickets.some(
        (tk) =>
          tk.status === "Pending Verification" || tk.status === "Work Completed"
      ),
    [visibleTickets]
  );

  const handleToggleLanguage = () => {
    const next: LanguageCode = lang === "en" ? "fil" : "en";
    setLang(next);
    try {
      localStorage.setItem(LANG_STORAGE_KEY, next);
    } catch {
      // ignore
    }
  };

  const handleTicketsMutated = useCallback(() => {
    setTicketsVersion((v) => v + 1);
  }, []);

  useEffect(() => {
    window.addEventListener("tickets-updated", handleTicketsMutated);
    window.addEventListener("storage", handleTicketsMutated);
    return () => {
      window.removeEventListener("tickets-updated", handleTicketsMutated);
      window.removeEventListener("storage", handleTicketsMutated);
    };
  }, [handleTicketsMutated]);

  const handleTrackTicket = useCallback((ticketId: string) => {
    setTrackedTicketId(ticketId);
    setActiveTab("reports");
  }, []);

  const handleInstallClick = async () => {
    const outcome = await triggerInstall();
    if (outcome === "ios-fallback") {
      setIosInstallDialogOpen(true);
    }
  };

  return (
    <div className="citizen-app mx-auto flex h-dvh w-full max-w-md flex-col overflow-hidden bg-slate-50 sm:border-x sm:border-slate-200 sm:shadow-xl">
      {/* TOP HEADER */}
      <header className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 py-2.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-700 text-xs font-extrabold tracking-tight text-white shadow-2xs">
            TC
          </div>
          <div className="min-w-0">
            <h1 className="truncate text-sm font-bold text-slate-950">
              {activeTab === "home"
                ? copy.homeHeaderTitle
                : copy.reportsHeaderTitle}
            </h1>
            <p className="truncate text-[11px] text-slate-500">
              {copy.headerSubtitle}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {!isOnline && (
            <Badge
              variant="outline"
              className="h-7 gap-1 border-amber-300 bg-amber-50 px-2 text-[10px] font-semibold text-amber-800"
            >
              <WifiOff className="h-3 w-3" />
              Offline
            </Badge>
          )}

          {canShowInstallButton && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={handleInstallClick}
              className="h-8 gap-1 rounded-lg border-emerald-200 bg-emerald-50 px-2 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100"
            >
              <Download className="h-3 w-3" />
              {copy.installApp}
            </Button>
          )}

          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={handleToggleLanguage}
            className="h-8 rounded-lg px-2.5 text-[11px] font-bold tracking-wide text-slate-700"
          >
            {copy.langToggle}
          </Button>
        </div>
      </header>

      {/* ACTIVE TAB BODY */}
      <main className="min-h-0 flex-1 overflow-hidden">
        {activeTab === "home" ? (
          <HomeTab
            lang={lang}
            deviceId={deviceId}
            isOnline={isOnline}
            onTicketsMutated={handleTicketsMutated}
            onTrackTicket={handleTrackTicket}
          />
        ) : (
          <ReportsTab
            lang={lang}
            deviceId={deviceId}
            tickets={visibleTickets}
            initialSelectedTicketId={trackedTicketId}
            onTicketsMutated={handleTicketsMutated}
          />
        )}
      </main>

      {/* STRICTLY TWO BOTTOM NAVIGATION TABS (HOME & REPORTS) */}
      <nav
        aria-label="Primary Navigation"
        className="grid shrink-0 grid-cols-2 border-t border-slate-200 bg-white px-3 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))]"
      >
        <button
          type="button"
          onClick={() => setActiveTab("home")}
          className={cn(
            "flex flex-col items-center justify-center gap-1 rounded-xl py-1.5 text-xs font-semibold transition-colors",
            activeTab === "home"
              ? "bg-emerald-50 text-emerald-700"
              : "text-slate-500 hover:text-slate-800"
          )}
        >
          <Camera className="h-5 w-5" />
          <span>{copy.tabHome}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("reports")}
          className={cn(
            "relative flex flex-col items-center justify-center gap-1 rounded-xl py-1.5 text-xs font-semibold transition-colors",
            activeTab === "reports"
              ? "bg-emerald-50 text-emerald-700"
              : "text-slate-500 hover:text-slate-800"
          )}
        >
          <div className="relative">
            <MapPin className="h-5 w-5" />
            {hasPendingVerification && (
              <span
                aria-hidden="true"
                className="absolute -top-0.5 -right-1.5 h-2 w-2 rounded-full bg-emerald-500 ring-2 ring-white"
              />
            )}
          </div>
          <span>{copy.tabReports}</span>
        </button>
      </nav>

      {/* iOS SAFARI INSTALL FALLBACK DIALOG */}
      <Dialog
        open={iosInstallDialogOpen}
        onOpenChange={setIosInstallDialogOpen}
      >
        <DialogContent className="max-w-[340px] rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-base">
              Install Tuguegarao Civic App
            </DialogTitle>
            <DialogDescription className="text-xs leading-relaxed">
              Add this app to your iPhone Home Screen for quick camera reporting
              and offline draft support:
            </DialogDescription>
          </DialogHeader>
          <ol className="space-y-2 text-xs text-slate-700">
            <li className="flex items-center gap-2">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-100 font-bold text-emerald-800">
                1
              </span>
              <span>
                Tap the <Share className="mx-0.5 inline h-3.5 w-3.5" />{" "}
                <strong>Share</strong> button in Safari.
              </span>
            </li>
            <li className="flex items-center gap-2">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-100 font-bold text-emerald-800">
                2
              </span>
              <span>
                Scroll down and tap <strong>Add to Home Screen</strong>.
              </span>
            </li>
          </ol>
        </DialogContent>
      </Dialog>

      <Toaster position="top-center" richColors />
    </div>
  );
}

export default App;
