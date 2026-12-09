import { runTicketAction } from "@/services/runTicketAction";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Camera,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  FileText,
  MapPin,
  Phone,
  Play,
  Printer,
  Send,
  ShieldAlert,
  Upload,
  Users,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { CITY_OFFICES, STATUS_COLORS } from "@/constants/civic";
import { cn } from "@/lib/utils";
import { getAllBarangays } from "@/services/barangayGeoService";
import { evaluateTicketSla } from "@/services/slaService";
import { ticketService } from "@/services/ticketService";
import type { Ticket } from "@/types/civic";

interface TicketActionSheetProps {
  ticket: Ticket | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onTicketUpdated: () => void;
}

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString("en-PH", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function compressUploadedPhoto(file: File): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const maxDim = 1024;
      const scale = Math.min(
        1,
        maxDim / Math.max(img.naturalWidth, img.naturalHeight)
      );
      const w = Math.max(1, Math.round(img.naturalWidth * scale));
      const h = Math.max(1, Math.round(img.naturalHeight * scale));
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/jpeg", 0.8));
      } else {
        resolve("");
      }
      URL.revokeObjectURL(url);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve("");
    };
    img.src = url;
  });
}

export function TicketActionSheet({
  ticket,
  open,
  onOpenChange,
  onTicketUpdated,
}: TicketActionSheetProps) {
  const barangays = useMemo(() => getAllBarangays(), []);
  const beforeInputRef = useRef<HTMLInputElement | null>(null);
  const afterInputRef = useRef<HTMLInputElement | null>(null);

  const [rejectFormOpen, setRejectFormOpen] = useState(false);
  const [rejectionReason, setRejectionReason] = useState("");
  const [disputeRejectOpen, setDisputeRejectOpen] = useState(false);
  const [disputeRejectReason, setDisputeRejectReason] = useState("");
  const [selectedOfficeKey, setSelectedOfficeKey] = useState<string>("");
  const [nearestLandmark, setNearestLandmark] = useState<string>("");
  const [dispatchNotes, setDispatchNotes] = useState<string>("");
  const [slipOpen, setSlipOpen] = useState(false);
  const [enlargedPhoto, setEnlargedPhoto] = useState<{
    src: string;
    label: string;
  } | null>(null);

  useEffect(() => {
    if (!ticket) return;
    setRejectFormOpen(false);
    setRejectionReason("");
    setDisputeRejectOpen(false);
    setDisputeRejectReason("");
    setSelectedOfficeKey(ticket.primary_office_id ?? "");
    setNearestLandmark(ticket.nearest_landmark ?? "");
    setDispatchNotes(ticket.dispatch_notes ?? "");
  }, [
    ticket?.ticket_id,
    ticket?.primary_office_id,
    ticket?.nearest_landmark,
    ticket?.dispatch_notes,
  ]);

  if (!ticket) {
    return (
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent side="right" className="w-full sm:max-w-[500px]" />
      </Sheet>
    );
  }

  const sla = evaluateTicketSla(ticket);

  const officeOptions = [
    ...CITY_OFFICES.map((o) => ({
      id: o.id,
      name: o.fullName,
    })),
    ...barangays.map((b) => ({
      id: `bgy-${b.psgcCode}`,
      name: `Barangay Council — ${b.name}`,
    })),
  ];

  const isPendingReview = ticket.status === "Submitted / Pending";
  const canAssignOffice =
    ticket.status === "Verified" ||
    ticket.status === "Reopened / Disputed" ||
    ticket.status === "Dispatched to [Office]" ||
    ticket.status === "In Progress";
  const canUpdateCrewProgress =
    ticket.status === "Dispatched to [Office]" ||
    ticket.status === "In Progress";
  const canCloseTicket =
    ticket.status === "Work Completed" ||
    ticket.status === "Pending Verification";

  const disputeNote =
    ticket.status === "Reopened / Disputed"
      ? [...ticket.history]
          .reverse()
          .find((h) => h.new_status === "Reopened / Disputed")?.note
      : null;

  const handleVerify = () => {
    return runTicketAction(async () => {
      await ticketService.verifyTicket(ticket.ticket_id);
      onTicketUpdated();
      toast.success(`${ticket.ticket_id} approved. Ready to assign to an office.`);
    });
  };

  const handleConfirmReject = () => {
    return runTicketAction(async () => {
      if (!rejectionReason.trim()) {
        toast.error("Please enter a reason before declining this report.");
        return;
      }
      await ticketService.rejectTicket(ticket.ticket_id, rejectionReason);
      setRejectFormOpen(false);
      setRejectionReason("");
      onTicketUpdated();
      toast.warning(`${ticket.ticket_id} declined. Reason sent to citizen.`);
    });
  };

  const handleDispatch = () => {
    return runTicketAction(async () => {
      const office = officeOptions.find((o) => o.id === selectedOfficeKey);
      if (!office) {
        toast.error("Select one office or barangay council.");
        return;
      }
      await ticketService.dispatchTicket(ticket.ticket_id, office.id, office.name, {
        nearestLandmark,
        dispatchNotes,
      });
      onTicketUpdated();
      toast.success(`Assigned ${ticket.ticket_id} to ${office.name}. SLA clock started.`);
    });
  };

  const handleRejectDispute = () => {
    return runTicketAction(async () => {
      if (!disputeRejectReason.trim()) {
        toast.error("Please enter a reason for rejecting this disputed claim.");
        return;
      }
      await ticketService.rejectDisputedClaim(ticket.ticket_id, disputeRejectReason);
      setDisputeRejectOpen(false);
      setDisputeRejectReason("");
      onTicketUpdated();
      toast.warning(`${ticket.ticket_id} dispute rejected. Closure upheld and reason sent to resident.`);
    });
  };

  const handleMarkInProgress = () => {
    return runTicketAction(async () => {
      await ticketService.markInProgress(ticket.ticket_id);
      onTicketUpdated();
      toast.success(`${ticket.ticket_id} marked as work started.`);
    });
  };

  const handleLogWorkCompleted = () => {
    return runTicketAction(async () => {
      await ticketService.logWorkCompleted(ticket.ticket_id);
      onTicketUpdated();
      toast.success(`${ticket.ticket_id} marked finished. Citizen prompted for repair photo.`);
    });
  };

  const handleApproveAfterPhoto = () => {
    return runTicketAction(async () => {
      await ticketService.approveAfterPhotoAndClose(ticket.ticket_id);
      onTicketUpdated();
      toast.success(`${ticket.ticket_id} confirmed and permanently closed.`);
    });
  };

  const handleForceClose = () => {
    return runTicketAction(async () => {
      await ticketService.forceCloseWithoutPhoto(ticket.ticket_id);
      onTicketUpdated();
      toast.warning(`${ticket.ticket_id} closed without a repair photo. Resident can reopen if unresolved.`);
    });
  };

  const handleUploadBeforePhoto = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    return runTicketAction(async () => {
      const file = e.target.files?.[0];
      e.target.value = "";
      if (!file)
        return;
      const dataUrl = await compressUploadedPhoto(file);
      if (!dataUrl)
        return;
      await ticketService.uploadAdminBeforePhoto(ticket.ticket_id, dataUrl);
      onTicketUpdated();
      toast.success("Reported issue photo updated.");
    });
  };

  const handleUploadAfterPhoto = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    return runTicketAction(async () => {
      const file = e.target.files?.[0];
      e.target.value = "";
      if (!file)
        return;
      const dataUrl = await compressUploadedPhoto(file);
      if (!dataUrl)
        return;
      await ticketService.uploadAdminAfterPhoto(ticket.ticket_id, dataUrl);
      onTicketUpdated();
      toast.success("Repair proof photo uploaded.");
    });
  };

  const dispatchSlipText = [
    `TUGUEGARAO CITY ACTION CENTER — DISPATCH SLIP`,
    `Ticket ID: ${ticket.ticket_id}`,
    `Assigned To: ${ticket.primary_office_name ?? "Unassigned"}`,
    `Issue Type: ${ticket.category} (Target: ${ticket.est_sla_label})`,
    `Barangay: ${ticket.barangay_name}`,
    `Nearest Landmark: ${nearestLandmark.trim() || ticket.nearest_landmark || "To be added soon (placeholder)"}`,
    `Dispatch Comments: ${dispatchNotes.trim() || ticket.dispatch_notes || "None"}`,
    `Reported By: ${ticket.reporter_name ?? "Resident"} (${ticket.mobile_number ?? "No mobile"})`,
    `Issue Details: ${ticket.description ?? "None provided"}`,
    `Please reply via SMS, radio, or logbook when work starts and finishes.`,
  ].join("\n");

  return (
    <>
      <input
        ref={beforeInputRef}
        type="file"
        accept="image/*"
        onChange={handleUploadBeforePhoto}
        className="hidden"
      />
      <input
        ref={afterInputRef}
        type="file"
        accept="image/*"
        onChange={handleUploadAfterPhoto}
        className="hidden"
      />

      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent
          side="right"
          className="flex w-full flex-col gap-0 bg-white p-0 sm:max-w-[490px]"
        >
          {/* Compact Header */}
          <SheetHeader className="gap-2 border-b border-slate-200 bg-slate-50/70 px-5 py-4 text-left">
            <div className="flex items-start justify-between gap-3 pr-7">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <SheetTitle className="text-lg font-bold tracking-tight text-slate-950">
                    {ticket.ticket_id}
                  </SheetTitle>
                  <Badge
                    variant="outline"
                    className={cn(
                      "text-[11px] font-semibold",
                      STATUS_COLORS[ticket.status]?.badgeClass
                    )}
                  >
                    {ticket.status}
                  </Badge>
                  {ticket.is_proxy_submission && (
                    <Badge variant="secondary" className="text-[10px]">
                      {ticket.intake_channel ?? "Logged by Staff"}
                    </Badge>
                  )}
                </div>
                <SheetDescription className="mt-1 text-xs font-medium text-slate-700">
                  {ticket.category} • {ticket.barangay_name}
                </SheetDescription>
              </div>

              <Badge
                variant="outline"
                className="shrink-0 gap-1 border-sky-200 bg-sky-50 px-2.5 py-1 text-xs font-semibold text-sky-900"
              >
                <Users className="h-3.5 w-3.5" />
                {ticket.confirmation_count}
              </Badge>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500">
              <span className="inline-flex items-center gap-1">
                <Phone className="h-3 w-3" />
                {ticket.reporter_name ?? "Resident"} •{" "}
                {ticket.mobile_number ?? "No number"}
              </span>
              {ticket.nearest_landmark && (
                <span className="inline-flex items-center gap-1 font-medium text-slate-700">
                  <MapPin className="h-3 w-3 text-emerald-700" />
                  {ticket.nearest_landmark}
                </span>
              )}
              <span>Reported {formatDateTime(ticket.created_at)}</span>
            </div>

            <div className="flex items-center justify-between rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs">
              <span className="inline-flex items-center gap-1.5 text-slate-600">
                <Clock className="h-3.5 w-3.5 text-slate-400" />
                {sla.started ? (
                  <>
                    Target Time (from dispatch):{" "}
                    <strong>{ticket.est_sla_label}</strong>
                  </>
                ) : (
                  <>
                    Starts on dispatch • Target:{" "}
                    <strong>{ticket.est_sla_label}</strong>
                  </>
                )}
              </span>
              <Badge variant="outline" className={sla.badgeClass}>
                {sla.badgeLabel}
              </Badge>
            </div>
          </SheetHeader>

          <ScrollArea className="min-h-0 flex-1">
            <div className="divide-y divide-slate-200">
              {/* Description & Important Notices */}
              {(ticket.description ||
                ticket.status === "Reopened / Disputed" ||
                ticket.dispute_rejection_reason ||
                (ticket.status === "Rejected" && ticket.rejection_reason)) && (
                <section className="space-y-2.5 px-5 py-4">
                  {ticket.description && (
                    <div className="rounded-lg bg-slate-50 px-3.5 py-2.5 text-xs leading-relaxed text-slate-700">
                      {ticket.description}
                    </div>
                  )}

                  {ticket.status === "Reopened / Disputed" && (
                    <Alert className="border-orange-300 bg-orange-50 text-orange-950">
                      <ShieldAlert className="h-4 w-4 text-orange-700" />
                      <AlertTitle className="text-xs font-bold">
                        Resident Reported Issue Still Not Fixed
                      </AlertTitle>
                      <AlertDescription className="mt-1 space-y-2.5 text-xs text-orange-900">
                        <p>
                          {disputeNote ??
                            "Original reporter reopened this ticket after closure without a repair photo."}
                        </p>
                        {!disputeRejectOpen ? (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => setDisputeRejectOpen(true)}
                            className="h-8 border-rose-300 bg-white text-xs font-semibold text-rose-700 hover:bg-rose-50"
                          >
                            <XCircle className="mr-1.5 h-3.5 w-3.5" />
                            Reject Disputed Claim
                          </Button>
                        ) : (
                          <div className="space-y-2 rounded-lg border border-rose-200 bg-white p-2.5">
                            <Label
                              htmlFor="dispute-reject-reason"
                              className="text-[11px] font-semibold text-rose-900"
                            >
                              Reason for Rejecting Dispute (Required)
                            </Label>
                            <Textarea
                              id="dispute-reject-reason"
                              value={disputeRejectReason}
                              onChange={(e) =>
                                setDisputeRejectReason(e.target.value)
                              }
                              placeholder="Explain why the repair is confirmed complete or why the dispute is declined..."
                              rows={2}
                              className="text-xs"
                            />
                            <div className="flex gap-2">
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() => setDisputeRejectOpen(false)}
                                className="flex-1 text-xs"
                              >
                                Cancel
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="destructive"
                                onClick={handleRejectDispute}
                                className="flex-1 text-xs"
                              >
                                Confirm Reject Dispute
                              </Button>
                            </div>
                          </div>
                        )}
                      </AlertDescription>
                    </Alert>
                  )}

                  {ticket.dispute_rejection_reason && (
                    <Alert className="border-slate-300 bg-slate-100 text-slate-900">
                      <XCircle className="h-4 w-4 text-slate-600" />
                      <AlertTitle className="text-xs font-bold">
                        Dispute Declined (Closure Upheld)
                      </AlertTitle>
                      <AlertDescription className="text-xs text-slate-700">
                        {ticket.dispute_rejection_reason}
                      </AlertDescription>
                    </Alert>
                  )}

                  {ticket.status === "Rejected" && ticket.rejection_reason && (
                    <Alert
                      variant="destructive"
                      className="border-rose-200 bg-rose-50 text-rose-950"
                    >
                      <XCircle className="h-4 w-4 text-rose-600" />
                      <AlertTitle className="text-xs font-bold">
                        Decline Reason Shown to Citizen
                      </AlertTitle>
                      <AlertDescription className="text-xs text-rose-800">
                        {ticket.rejection_reason}
                      </AlertDescription>
                    </Alert>
                  )}
                </section>
              )}

              {/* Step 1: Review New Report */}
              {isPendingReview && (
                <section className="space-y-3 px-5 py-4">
                  <div>
                    <h3 className="text-xs font-bold text-slate-900">
                      Review Report
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Confirm this is a valid city issue before assigning an
                      office, or decline with a reason.
                    </p>
                  </div>

                  {!rejectFormOpen ? (
                    <div className="grid grid-cols-2 gap-2.5">
                      <Button
                        type="button"
                        onClick={handleVerify}
                        className="h-9 bg-emerald-700 text-xs font-semibold text-white hover:bg-emerald-800"
                      >
                        <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />
                        Approve Report
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setRejectFormOpen(true)}
                        className="h-9 border-rose-200 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                      >
                        <XCircle className="mr-1.5 h-3.5 w-3.5" />
                        Decline Report
                      </Button>
                    </div>
                  ) : (
                    <div className="space-y-2.5 rounded-lg border border-rose-200 bg-rose-50/50 p-3">
                      <Label
                        htmlFor="reject-reason"
                        className="text-xs font-semibold text-rose-900"
                      >
                        Reason for Declining (Required — shown to resident)
                      </Label>
                      <Textarea
                        id="reject-reason"
                        value={rejectionReason}
                        onChange={(e) => setRejectionReason(e.target.value)}
                        placeholder="e.g., Private property issue or scheduled regular barangay collection..."
                        rows={2}
                        className="bg-white text-xs"
                      />
                      <div className="flex gap-2">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => setRejectFormOpen(false)}
                          className="flex-1 bg-white text-xs"
                        >
                          Cancel
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="destructive"
                          onClick={handleConfirmReject}
                          className="flex-1 text-xs"
                        >
                          Confirm Decline
                        </Button>
                      </div>
                    </div>
                  )}
                </section>
              )}

              {/* Step 2: Assign Office or Barangay */}
              {canAssignOffice && (
                <section className="space-y-3 px-5 py-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-xs font-bold text-slate-900">
                        Assign to Office or Barangay
                      </h3>
                      <p className="text-[11px] text-slate-500">
                        Select one responsible office or barangay council.
                      </p>
                    </div>
                    {ticket.primary_office_name && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setSlipOpen(true)}
                        className="h-7 gap-1 px-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-50"
                      >
                        <FileText className="h-3.5 w-3.5" />
                        Dispatch Slip
                      </Button>
                    )}
                  </div>

                  <div className="space-y-2.5">
                    <div className="space-y-1">
                      <Label
                        htmlFor="nearest-landmark"
                        className="text-[11px] font-semibold text-slate-700"
                      >
                        Nearest Landmark{" "}
                        <span className="font-normal text-slate-400">
                          (Auto-landmark lookup to be added soon)
                        </span>
                      </Label>
                      <Input
                        id="nearest-landmark"
                        value={nearestLandmark}
                        onChange={(e) => setNearestLandmark(e.target.value)}
                        placeholder="e.g., Near Public Market / Across Barangay Hall..."
                        className="h-8 text-xs"
                      />
                    </div>

                    <div className="space-y-1">
                      <Label
                        htmlFor="dispatch-notes"
                        className="text-[11px] font-semibold text-slate-700"
                      >
                        Comments / Instructions for Field Crew
                      </Label>
                      <Textarea
                        id="dispatch-notes"
                        value={dispatchNotes}
                        onChange={(e) => setDispatchNotes(e.target.value)}
                        placeholder="Add landmark notes, street access details, or crew instructions..."
                        rows={2}
                        className="text-xs"
                      />
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <Select
                      value={selectedOfficeKey}
                      onValueChange={setSelectedOfficeKey}
                    >
                      <SelectTrigger className="h-9 flex-1 text-xs">
                        <SelectValue placeholder="Choose office or barangay..." />
                      </SelectTrigger>
                      <SelectContent className="max-h-[260px]">
                        <SelectGroup>
                          <SelectLabel>City Offices</SelectLabel>
                          {CITY_OFFICES.map((office) => (
                            <SelectItem key={office.id} value={office.id}>
                              {office.fullName}
                            </SelectItem>
                          ))}
                        </SelectGroup>
                        <SelectGroup>
                          <SelectLabel>
                            Barangay Councils (49 Barangays)
                          </SelectLabel>
                          {barangays.map((bgy) => (
                            <SelectItem
                              key={bgy.psgcCode}
                              value={`bgy-${bgy.psgcCode}`}
                            >
                              Barangay Council — {bgy.name}
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      </SelectContent>
                    </Select>

                    <Button
                      type="button"
                      disabled={!selectedOfficeKey}
                      onClick={handleDispatch}
                      className="h-9 shrink-0 bg-indigo-600 px-3.5 text-xs font-semibold text-white hover:bg-indigo-700"
                    >
                      <Send className="mr-1.5 h-3.5 w-3.5" />
                      {ticket.primary_office_name ? "Reassign" : "Assign"}
                    </Button>
                  </div>

                  {!ticket.primary_office_name && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setSlipOpen(true)}
                      className="h-8 w-full gap-1.5 text-xs font-medium text-slate-700"
                    >
                      <FileText className="h-3.5 w-3.5" />
                      Preview Printable / SMS Dispatch Slip
                    </Button>
                  )}
                </section>
              )}

              {/* Step 3: Field Crew Updates */}
              {canUpdateCrewProgress && (
                <section className="space-y-3 px-5 py-4">
                  <div>
                    <h3 className="text-xs font-bold text-slate-900">
                      Field Crew Progress
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Update this ticket when the crew confirms via radio, SMS,
                      or logbook.
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <Button
                      type="button"
                      variant={
                        ticket.status === "In Progress"
                          ? "secondary"
                          : "outline"
                      }
                      disabled={ticket.status === "In Progress"}
                      onClick={handleMarkInProgress}
                      className="h-9 text-xs font-semibold"
                    >
                      {ticket.status === "In Progress" ? (
                        <>
                          <Check className="mr-1.5 h-3.5 w-3.5" />
                          Work Started
                        </>
                      ) : (
                        <>
                          <Play className="mr-1.5 h-3.5 w-3.5" />
                          Mark Work Started
                        </>
                      )}
                    </Button>

                    <Button
                      type="button"
                      onClick={handleLogWorkCompleted}
                      className="h-9 bg-teal-700 text-xs font-semibold text-white hover:bg-teal-800"
                    >
                      <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />
                      Mark Work Finished
                    </Button>
                  </div>
                </section>
              )}

              {/* Step 4: Confirm Repair & Close */}
              {canCloseTicket && (
                <section className="space-y-3 bg-emerald-50/40 px-5 py-4">
                  <div>
                    <h3 className="text-xs font-bold text-emerald-950">
                      Confirm Repair &amp; Close
                    </h3>
                    <p className="text-[11px] text-emerald-800">
                      {ticket.after_photo_url
                        ? "A repair photo is attached. Confirming closes this report permanently."
                        : "Waiting for a repair photo from the resident—or upload one below if the crew sent it."}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <Button
                      type="button"
                      disabled={!ticket.after_photo_url}
                      onClick={handleApproveAfterPhoto}
                      className="h-9 bg-emerald-700 text-xs font-semibold text-white hover:bg-emerald-800"
                    >
                      <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />
                      Confirm &amp; Close
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleForceClose}
                      className="h-9 border-amber-300 bg-white text-xs font-semibold text-amber-900 hover:bg-amber-50"
                    >
                      <AlertTriangle className="mr-1.5 h-3.5 w-3.5" />
                      Close Without Photo
                    </Button>
                  </div>
                </section>
              )}

              {/* Photos Section (Reported + Repair Proof with Admin Upload) */}
              <section className="space-y-3 px-5 py-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold text-slate-900">Photos</h3>
                  <span className="text-[11px] text-slate-500">
                    Click photo to enlarge
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {/* Reported Photo (Before) */}
                  <div className="space-y-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setEnlargedPhoto({
                          src: ticket.before_photo_url,
                          label: "Reported Issue Photo",
                        })
                      }
                      className="relative block h-24 w-full overflow-hidden rounded-lg border border-slate-200 bg-slate-900 text-left"
                    >
                      <img
                        src={ticket.before_photo_url}
                        alt="Reported issue"
                        className="h-full w-full object-cover"
                      />
                      <span className="absolute bottom-1.5 left-1.5 rounded bg-slate-950/80 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                        Reported Photo
                      </span>
                    </button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => beforeInputRef.current?.click()}
                      className="h-7 w-full gap-1 text-[11px] font-medium text-slate-700"
                    >
                      <Upload className="h-3 w-3" />
                      Replace Photo
                    </Button>
                  </div>

                  {/* Repair Proof Photo (After) */}
                  <div className="space-y-1.5">
                    {ticket.after_photo_url ? (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            setEnlargedPhoto({
                              src: ticket.after_photo_url!,
                              label: "Repair Proof Photo",
                            })
                          }
                          className="relative block h-24 w-full overflow-hidden rounded-lg border border-slate-200 bg-slate-900 text-left"
                        >
                          <img
                            src={ticket.after_photo_url}
                            alt="Repair proof"
                            className="h-full w-full object-cover"
                          />
                          <span className="absolute bottom-1.5 left-1.5 rounded bg-emerald-700/90 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                            Repair Photo
                          </span>
                        </button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => afterInputRef.current?.click()}
                          className="h-7 w-full gap-1 text-[11px] font-medium text-slate-700"
                        >
                          <Upload className="h-3 w-3" />
                          Replace Repair Photo
                        </Button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => afterInputRef.current?.click()}
                          className="flex h-24 w-full flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50 p-2 text-center text-slate-500 transition-colors hover:border-emerald-400 hover:bg-emerald-50/40 hover:text-emerald-800"
                        >
                          <Camera className="mb-1 h-4 w-4" />
                          <span className="text-[11px] font-semibold">
                            No Repair Photo Yet
                          </span>
                          <span className="text-[10px] text-slate-400">
                            Click to upload
                          </span>
                        </button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => afterInputRef.current?.click()}
                          className="h-7 w-full gap-1 text-[11px] font-medium text-emerald-700 hover:bg-emerald-50"
                        >
                          <Upload className="h-3 w-3" />
                          Upload Repair Photo
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              </section>

              {/* Activity Log */}
              <section className="space-y-2.5 px-5 py-4">
                <h3 className="text-xs font-bold text-slate-900">
                  Activity Log
                </h3>
                <div className="divide-y divide-slate-100 rounded-lg border border-slate-200 bg-slate-50/50 px-3">
                  {ticket.history.map((entry, idx) => (
                    <div
                      key={`${entry.ticket_id}-${idx}`}
                      className="flex items-start justify-between gap-3 py-2.5 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-900">
                          {entry.new_status}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {entry.changed_by}
                          {entry.note ? ` — ${entry.note}` : ""}
                        </p>
                      </div>
                      <span className="shrink-0 text-[10px] text-slate-400">
                        {formatDateTime(entry.changed_at)}
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          </ScrollArea>
        </SheetContent>
      </Sheet>

      {/* Printable / SMS Dispatch Slip Dialog */}
      <Dialog open={slipOpen} onOpenChange={setSlipOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base">
              Printable / SMS Dispatch Slip
            </DialogTitle>
            <DialogDescription className="text-xs">
              Send this work order to the assigned office or barangay council
              by SMS, two-way radio, or printed copy.
            </DialogDescription>
          </DialogHeader>
          <pre className="whitespace-pre-wrap rounded-lg border border-slate-200 bg-slate-50 p-3 font-mono text-xs text-slate-800">
            {dispatchSlipText}
          </pre>
          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                navigator.clipboard?.writeText(dispatchSlipText);
                toast.success("Dispatch slip copied.");
              }}
            >
              <Copy className="mr-1.5 h-3.5 w-3.5" />
              Copy Text
            </Button>
            <Button
              type="button"
              onClick={() => window.print()}
              className="bg-slate-900 text-white hover:bg-slate-800"
            >
              <Printer className="mr-1.5 h-3.5 w-3.5" />
              Print Slip
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Enlarged Photo Dialog */}
      <Dialog
        open={enlargedPhoto !== null}
        onOpenChange={(isOpen) => {
          if (!isOpen) setEnlargedPhoto(null);
        }}
      >
        <DialogContent className="max-w-lg overflow-hidden p-0">
          <DialogHeader className="px-4 pt-4 pb-2">
            <DialogTitle className="text-sm">{enlargedPhoto?.label}</DialogTitle>
          </DialogHeader>
          {enlargedPhoto && (
            <div className="max-h-[70dvh] w-full overflow-hidden bg-slate-950">
              <img
                src={enlargedPhoto.src}
                alt={enlargedPhoto.label}
                className="h-full w-full object-contain"
              />
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
