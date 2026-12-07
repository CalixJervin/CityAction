import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Clock,
  Info,
  Search,
  ThumbsUp,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { CameraCaptureField } from "@/components/CameraCaptureField";
import { TuguegaraoReportsMap } from "@/components/map/TuguegaraoReportsMap";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import {
  ARCHIVE_VISIBILITY_DAYS,
  STATUS_COLORS,
  isOpenForDeduplication,
} from "@/constants/civic";
import { t } from "@/i18n/translations";
import { cn } from "@/lib/utils";
import { ticketService } from "@/services/ticketService";
import type { LanguageCode, Ticket } from "@/types/civic";

interface ReportsTabProps {
  lang: LanguageCode;
  deviceId: string;
  tickets: Ticket[];
  initialSelectedTicketId: string | null;
  onTicketsMutated: () => void;
}

function formatShortTimestamp(iso: string): string {
  const date = new Date(iso);
  return date.toLocaleString("en-PH", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function remainingDaysBeforeArchive(resolvedAt: string | null): number {
  if (!resolvedAt) return ARCHIVE_VISIBILITY_DAYS;
  const elapsedDays = (Date.now() - new Date(resolvedAt).getTime()) / 86_400_000;
  return Math.max(1, Math.ceil(ARCHIVE_VISIBILITY_DAYS - elapsedDays));
}

export function ReportsTab({
  lang,
  deviceId,
  tickets,
  initialSelectedTicketId,
  onTicketsMutated,
}: ReportsTabProps) {
  const copy = t(lang);
  const [searchQuery, setSearchQuery] = useState(
    initialSelectedTicketId ?? ""
  );
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(
    initialSelectedTicketId
  );
  const [afterPhotoModalOpen, setAfterPhotoModalOpen] = useState(false);
  const [pendingAfterPhoto, setPendingAfterPhoto] = useState<string | null>(
    null
  );
  const [showAllChips, setShowAllChips] = useState(false);
  const [enlargedPhoto, setEnlargedPhoto] = useState<{
    src: string;
    label: string;
  } | null>(null);

  useEffect(() => {
    if (initialSelectedTicketId) {
      setSearchQuery(initialSelectedTicketId);
      setSelectedTicketId(initialSelectedTicketId);
    }
  }, [initialSelectedTicketId]);

  const activeTicket = useMemo(() => {
    if (selectedTicketId) {
      return tickets.find((tk) => tk.ticket_id === selectedTicketId) ?? null;
    }
    if (searchQuery.trim()) {
      return ticketService.getTicketById(deviceId, searchQuery);
    }
    return null;
  }, [tickets, selectedTicketId, searchQuery, deviceId]);

  const sortedTickets = useMemo(
    () =>
      [...tickets].sort(
        (left, right) =>
          Date.parse(right.created_at) - Date.parse(left.created_at)
      ),
    [tickets]
  );

  const visibleChips = useMemo(() => {
    if (showAllChips || sortedTickets.length <= 5) {
      return sortedTickets;
    }
    return sortedTickets.slice(0, 5);
  }, [sortedTickets, showAllChips]);

  const handleSelectTicket = (ticket: Ticket) => {
    setSelectedTicketId(ticket.ticket_id);
    setSearchQuery(ticket.ticket_id);
  };

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    const trimmed = value.trim().toUpperCase();
    if (!trimmed) {
      setSelectedTicketId(null);
      return;
    }
    const found = tickets.find(
      (tk) =>
        tk.ticket_id.toUpperCase() === trimmed ||
        tk.ticket_id.toUpperCase().endsWith(trimmed)
    );
    setSelectedTicketId(found ? found.ticket_id : null);
  };

  const handleClearSearch = () => {
    setSearchQuery("");
    setSelectedTicketId(null);
  };

  const handleUpvote = (ticketId: string) => {
    ticketService.upvoteTicket(deviceId, ticketId);
    onTicketsMutated();
    toast.success(copy.dedupSuccessToast);
  };

  const handleDispute = (ticketId: string) => {
    ticketService.disputeTicket(deviceId, ticketId);
    onTicketsMutated();
    toast.warning("Ticket reopened and flagged for Action Center review.");
  };

  const handleSubmitAfterPhoto = () => {
    if (!activeTicket || !pendingAfterPhoto) return;
    ticketService.submitAfterPhoto(
      deviceId,
      activeTicket.ticket_id,
      pendingAfterPhoto
    );
    setPendingAfterPhoto(null);
    setAfterPhotoModalOpen(false);
    onTicketsMutated();
    toast.success("After-photo submitted! Ticket marked as Resolved.");
  };

  return (
    <div className="flex h-full flex-col overflow-hidden">
      {/* ~1/3 screen height Reports Map */}
      <TuguegaraoReportsMap
        tickets={tickets}
        selectedTicketId={activeTicket?.ticket_id ?? null}
        deviceId={deviceId}
        onSelectTicket={handleSelectTicket}
        useMyLocationLabel={copy.useMyLocation}
        yourPinLabel={copy.yourPinLegend}
        verifyLabel={copy.verifyLegend}
        explorePrompt={copy.explorePrompt}
      />

      {/* Search Bar */}
      <div className="border-b border-slate-100 bg-white px-4 py-2.5">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            value={searchQuery}
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder={copy.searchPlaceholder}
            className="h-10 bg-slate-50 pr-9 pl-9 text-xs font-medium"
          />
          {searchQuery && (
            <Button
              type="button"
              size="icon"
              variant="ghost"
              aria-label="Clear search"
              onClick={handleClearSearch}
              className="absolute top-1/2 right-1 h-7 w-7 -translate-y-1/2 rounded-full text-slate-400"
            >
              <X className="h-3.5 w-3.5" />
            </Button>
          )}
        </div>

        {/* 6 quick ticket chips below search (5 tickets + 6th toggle chip) */}
        {!activeTicket && !searchQuery.trim() && sortedTickets.length > 0 && (
          <div
            className={cn(
              "mt-2.5 flex gap-1.5 pb-0.5",
              showAllChips ? "flex-wrap" : "overflow-x-auto"
            )}
          >
            {visibleChips.map((tk) => {
              const shortCode = tk.ticket_id.replace("TUG-2026-", "#");
              const dotHex = STATUS_COLORS[tk.status]?.hex ?? "#475569";
              return (
                <button
                  key={tk.ticket_id}
                  type="button"
                  onClick={() => handleSelectTicket(tk)}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 shadow-2xs transition-colors hover:bg-slate-50"
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: dotHex }}
                  />
                  {shortCode}
                </button>
              );
            })}

            {sortedTickets.length > 5 && (
              <button
                type="button"
                onClick={() => setShowAllChips((prev) => !prev)}
                className="inline-flex shrink-0 items-center rounded-full border border-slate-300 bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-200"
              >
                {showAllChips
                  ? copy.showLessChips
                  : `+${sortedTickets.length - 5} ${copy.moreChips}`}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Scrollable Ticket Detail Panel */}
      <ScrollArea className="min-h-0 flex-1 bg-slate-50/70">
        {!activeTicket ? (
          <div className="px-4 py-8 text-center">
            <p className="text-xs font-medium text-slate-500">
              {searchQuery.trim() ? copy.noTicketFound : copy.selectQuickOrPin}
            </p>
          </div>
        ) : (
          <div className="space-y-4 px-4 py-4 pb-8">
            {/* Ticket Header */}
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <h2 className="text-base font-extrabold tracking-tight text-slate-950">
                    {activeTicket.ticket_id}
                  </h2>
                  {activeTicket.reporter_device_id === deviceId && (
                    <Badge className="bg-slate-900 px-2 py-0.5 text-[10px] font-semibold text-white">
                      {copy.yourReportBadge}
                    </Badge>
                  )}
                </div>
                <p className="mt-0.5 text-xs font-medium text-slate-600">
                  {activeTicket.category} • {activeTicket.barangay_name}
                </p>
              </div>

              <Badge
                variant="outline"
                className={cn(
                  "shrink-0 px-2.5 py-0.5 text-[11px] font-semibold",
                  STATUS_COLORS[activeTicket.status]?.badgeClass
                )}
              >
                {activeTicket.status}
              </Badge>
            </div>

            {/* CONDITIONAL BANNER 1: Pending Verification / Work Completed */}
            {(activeTicket.status === "Pending Verification" ||
              activeTicket.status === "Work Completed") && (
              <Alert className="border-teal-300 bg-teal-50 text-teal-950">
                <CheckCircle2 className="h-4 w-4 text-teal-700" />
                <AlertTitle className="text-xs font-bold text-teal-950">
                  {copy.verifyBannerTitle}
                </AlertTitle>
                <AlertDescription className="mt-1 space-y-2.5 text-xs text-teal-800">
                  <p>
                    {activeTicket.primary_office_name ?? "Field crew"} logged
                    work completed. Upload an after-photo to confirm and close
                    this ticket.
                  </p>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => {
                      setPendingAfterPhoto(null);
                      setAfterPhotoModalOpen(true);
                    }}
                    className="h-9 w-full gap-1.5 bg-teal-700 text-xs font-semibold text-white hover:bg-teal-800"
                  >
                    <Camera className="h-3.5 w-3.5" />
                    {copy.verifyBannerBtn}
                  </Button>
                </AlertDescription>
              </Alert>
            )}

            {/* CONDITIONAL BANNER 2: Force-Closed Resolved Without Approved After-Photo */}
            {activeTicket.status === "Resolved" &&
              !activeTicket.after_photo_approved && (
                <Alert className="border-amber-300 bg-amber-50 text-amber-950">
                  <AlertTriangle className="h-4 w-4 text-amber-700" />
                  <AlertDescription className="space-y-2.5 text-xs text-amber-900">
                    <p>
                      Closed by Action Center without a citizen after-photo.
                      Visible for{" "}
                      {remainingDaysBeforeArchive(activeTicket.resolved_at)}{" "}
                      more days before archiving.
                    </p>
                    {activeTicket.reporter_device_id === deviceId ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => handleDispute(activeTicket.ticket_id)}
                        className="h-9 w-full gap-1.5 border-amber-400 bg-white text-xs font-semibold text-amber-900 hover:bg-amber-100"
                      >
                        <AlertTriangle className="h-3.5 w-3.5" />
                        {copy.disputeBannerBtn}
                      </Button>
                    ) : (
                      <p className="text-[11px] font-medium text-amber-800">
                        Only the original reporter can dispute this closure.
                      </p>
                    )}
                  </AlertDescription>
                </Alert>
              )}

            {/* CONDITIONAL BANNER 2B: Admin Rejected a Disputed Claim */}
            {activeTicket.status === "Resolved" &&
              activeTicket.dispute_rejection_reason && (
                <Alert className="border-slate-300 bg-slate-100 text-slate-900">
                  <Info className="h-4 w-4 text-slate-700" />
                  <AlertTitle className="text-xs font-bold text-slate-900">
                    Action Center Dispute Decision
                  </AlertTitle>
                  <AlertDescription className="mt-1 text-xs leading-relaxed text-slate-700">
                    {activeTicket.dispute_rejection_reason}
                  </AlertDescription>
                </Alert>
              )}

            {/* CONDITIONAL BANNER 3: Rejected Mandatory Reviewer Note */}
            {activeTicket.status === "Rejected" &&
              activeTicket.rejection_reason && (
                <Alert
                  variant="destructive"
                  className="border-rose-200 bg-rose-50 text-rose-950"
                >
                  <Info className="h-4 w-4 text-rose-600" />
                  <AlertTitle className="text-xs font-bold text-rose-900">
                    {copy.reviewerNoteTitle}
                  </AlertTitle>
                  <AlertDescription className="mt-1 text-xs leading-relaxed text-rose-800">
                    {activeTicket.rejection_reason}
                  </AlertDescription>
                </Alert>
              )}

            {/* PHOTOGRAPHIC TRAIL */}
            <section className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold tracking-wider text-slate-500">
                  {copy.photographicTrail}
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600">
                  <ThumbsUp className="h-3 w-3 text-slate-500" />
                  {activeTicket.confirmation_count}{" "}
                  {activeTicket.confirmation_count === 1
                    ? copy.citizenConfirmedSingular
                    : copy.citizensConfirmed}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {/* Before Photo */}
                <Card className="overflow-hidden border-slate-200 bg-slate-900 py-0 shadow-none">
                  <button
                    type="button"
                    onClick={() =>
                      setEnlargedPhoto({
                        src: activeTicket.before_photo_url,
                        label: copy.beforePhoto,
                      })
                    }
                    className="relative block h-20 w-full text-left"
                  >
                    <img
                      src={activeTicket.before_photo_url}
                      alt={copy.beforePhoto}
                      className="h-full w-full object-cover"
                    />
                    <span className="absolute bottom-1.5 left-1.5 rounded bg-slate-950/75 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                      {copy.beforePhoto}
                    </span>
                  </button>
                </Card>

                {/* After Proof / Placeholder */}
                <Card className="overflow-hidden border-slate-200 bg-white py-0 shadow-none">
                  {activeTicket.after_photo_url ? (
                    <button
                      type="button"
                      onClick={() =>
                        setEnlargedPhoto({
                          src: activeTicket.after_photo_url!,
                          label: copy.afterProof,
                        })
                      }
                      className="relative block h-20 w-full bg-slate-900 text-left"
                    >
                      <img
                        src={activeTicket.after_photo_url}
                        alt={copy.afterProof}
                        className="h-full w-full object-cover"
                      />
                      <span className="absolute bottom-1.5 left-1.5 rounded bg-emerald-700/90 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                        {copy.afterProof}
                      </span>
                    </button>
                  ) : (
                    <div className="flex h-20 flex-col items-center justify-center bg-slate-100 p-2 text-center text-slate-400">
                      <Clock className="mb-1 h-4 w-4" />
                      <span className="text-[10px] font-medium">
                        {activeTicket.status === "Rejected"
                          ? copy.ticketDeclined
                          : copy.awaitingAfterPhoto}
                      </span>
                    </div>
                  )}
                </Card>
              </div>

              {activeTicket.description && (
                <p className="text-xs italic leading-relaxed text-slate-600">
                  &ldquo;{activeTicket.description}&rdquo;
                </p>
              )}

              {isOpenForDeduplication(activeTicket.status) && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => handleUpvote(activeTicket.ticket_id)}
                  className="h-9 w-full gap-1.5 border-emerald-200 bg-white text-xs font-semibold text-emerald-700 hover:bg-emerald-50"
                >
                  <ThumbsUp className="h-3.5 w-3.5" />
                  {copy.upvoteReportBtn} ({activeTicket.confirmation_count})
                </Button>
              )}
            </section>

            <Separator />

            {/* STATUS TIMELINE */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold tracking-wider text-slate-500">
                  {copy.statusTimeline}
                </span>
                <span className="text-[11px] font-medium text-slate-400">
                  Est. SLA: {activeTicket.est_sla_label}
                </span>
              </div>

              <Card className="border-slate-200 bg-white py-0 shadow-none">
                <CardContent className="divide-y divide-slate-100 p-3">
                  {activeTicket.history.map((entry, idx) => {
                    const dotColor =
                      STATUS_COLORS[entry.new_status]?.hex ?? "#64748b";
                    return (
                      <div
                        key={`${entry.ticket_id}-${idx}`}
                        className="flex items-start justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                      >
                        <div className="flex items-start gap-2.5">
                          <span
                            className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full"
                            style={{ backgroundColor: dotColor }}
                          />
                          <div>
                            <p className="text-xs font-semibold text-slate-900">
                              {entry.new_status}
                            </p>
                            {entry.note && (
                              <p className="text-[11px] text-slate-500">
                                {entry.note}
                              </p>
                            )}
                          </div>
                        </div>
                        <span className="shrink-0 text-[10px] font-medium text-slate-400">
                          {formatShortTimestamp(entry.changed_at)}
                        </span>
                      </div>
                    );
                  })}
                </CardContent>
              </Card>
            </section>
          </div>
        )}
      </ScrollArea>

      {/* AFTER-PHOTO VERIFICATION DIALOG */}
      <Dialog open={afterPhotoModalOpen} onOpenChange={setAfterPhotoModalOpen}>
        <DialogContent className="max-w-[360px] rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-base">
              {copy.verifyBannerBtn}
            </DialogTitle>
            <DialogDescription className="text-xs">
              Capture a live after-photo of {activeTicket?.ticket_id} to verify
              the repair.
            </DialogDescription>
          </DialogHeader>

          <CameraCaptureField
            photoDataUrl={pendingAfterPhoto}
            onCapture={setPendingAfterPhoto}
            onRemove={() => setPendingAfterPhoto(null)}
            titleLabel={copy.openCameraTitle}
            subtitleLabel={copy.openCameraSubtitle}
            retakeLabel={copy.retakePhoto}
            removeLabel={copy.removePhoto}
            attachedLabel={copy.photoAttached}
            tapPreviewLabel={copy.tapToPreview}
          />

          <div className="flex gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              className="flex-1"
              onClick={() => setAfterPhotoModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={!pendingAfterPhoto}
              onClick={handleSubmitAfterPhoto}
              className="flex-1 bg-teal-700 text-white hover:bg-teal-800"
            >
              Confirm Fix
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* ENLARGED PHOTO DIALOG */}
      <Dialog
        open={enlargedPhoto !== null}
        onOpenChange={(isOpen) => {
          if (!isOpen) setEnlargedPhoto(null);
        }}
      >
        <DialogContent className="max-w-sm overflow-hidden p-0">
          <DialogHeader className="px-4 pt-4 pb-2">
            <DialogTitle className="text-sm">{enlargedPhoto?.label}</DialogTitle>
          </DialogHeader>
          {enlargedPhoto && (
            <div className="max-h-[65dvh] w-full overflow-hidden bg-slate-950">
              <img
                src={enlargedPhoto.src}
                alt={enlargedPhoto.label}
                className="h-full w-full object-contain"
              />
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
