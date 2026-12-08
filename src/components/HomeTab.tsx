import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  MapPin,
  Smartphone,
  ThumbsUp,
  WifiOff,
} from "lucide-react";
import { toast } from "sonner";
import { BarangayCombobox } from "@/components/BarangayCombobox";
import { CameraCaptureField } from "@/components/CameraCaptureField";
import { TuguegaraoHomeMap } from "@/components/map/TuguegaraoHomeMap";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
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
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  CATEGORY_CONFIG,
  TUGUEGARAO_CENTER,
} from "@/constants/civic";
import { t } from "@/i18n/translations";
import {
  detectBarangayAtPoint,
  getAllBarangays,
  getBarangayCenter,
} from "@/services/barangayGeoService";
import {
  clearReportDraft,
  loadReportDraft,
  saveReportDraft,
} from "@/services/offlineDraftStore";
import { ticketService } from "@/services/ticketService";
import type {
  BarangayOption,
  IssueCategory,
  LanguageCode,
  Ticket,
} from "@/types/civic";

interface HomeTabProps {
  lang: LanguageCode;
  deviceId: string;
  isOnline: boolean;
  onTicketsMutated: () => void;
  onTrackTicket: (ticketId: string) => void;
}

export function HomeTab({
  lang,
  deviceId,
  isOnline,
  onTicketsMutated,
  onTrackTicket,
}: HomeTabProps) {
  const copy = t(lang);
  const allBarangays = useMemo(() => getAllBarangays(), []);

  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null);
  const [category, setCategory] = useState<IssueCategory | "">("");
  const [lng, setLng] = useState<number>(TUGUEGARAO_CENTER[0]);
  const [lat, setLat] = useState<number>(TUGUEGARAO_CENTER[1]);
  const [barangayId, setBarangayId] = useState<number | null>(null);
  const [barangayName, setBarangayName] = useState<string>("");
  const [isBarangayManuallyOverridden, setIsBarangayManuallyOverridden] =
    useState(false);
  const [hasUserMovedPin, setHasUserMovedPin] = useState(false);
  const [isOutOfBounds, setIsOutOfBounds] = useState(false);
  const [description, setDescription] = useState("");
  const [mobileNumber, setMobileNumber] = useState("");

  const [fullscreenMapOpen, setFullscreenMapOpen] = useState(false);
  const [dedupMatch, setDedupMatch] = useState<{
    ticket: Ticket;
    distanceMeters: number;
  } | null>(null);
  const [submittedTicket, setSubmittedTicket] = useState<Ticket | null>(null);
  const [draftLoaded, setDraftLoaded] = useState(false);

  const prevOnlineRef = useRef(isOnline);

  // Restore offline draft from IndexedDB on mount
  useEffect(() => {
    let active = true;
    loadReportDraft().then((draft) => {
      if (!active) return;
      if (draft) {
        setPhotoDataUrl(draft.beforePhotoDataUrl);
        setCategory(draft.category);
        setLng(draft.lng);
        setLat(draft.lat);
        setBarangayId(draft.barangayId);
        setBarangayName(draft.barangayName);
        setIsBarangayManuallyOverridden(draft.isBarangayManuallyOverridden);
        setDescription(draft.description);
        setMobileNumber(draft.mobileNumber);

        const detected = detectBarangayAtPoint(draft.lng, draft.lat);
        setIsOutOfBounds(detected === null);
      } else {
        const detected = detectBarangayAtPoint(
          TUGUEGARAO_CENTER[0],
          TUGUEGARAO_CENTER[1]
        );
        if (detected) {
          setBarangayId(detected.psgcCode);
          setBarangayName(detected.name);
          setIsOutOfBounds(false);
        } else {
          setIsOutOfBounds(true);
        }
      }
      setDraftLoaded(true);
    });
    return () => {
      active = false;
    };
  }, []);

  // Auto-save active draft to IndexedDB whenever form fields change
  useEffect(() => {
    if (!draftLoaded) return;
    const hasContent =
      Boolean(photoDataUrl) ||
      Boolean(category) ||
      Boolean(description.trim()) ||
      Boolean(mobileNumber.trim()) ||
      isBarangayManuallyOverridden;

    if (!hasContent) {
      clearReportDraft();
      return;
    }

    saveReportDraft({
      id: "active-draft",
      beforePhotoDataUrl: photoDataUrl,
      category,
      lng,
      lat,
      barangayId,
      barangayName,
      isBarangayManuallyOverridden,
      description,
      mobileNumber,
      updatedAt: new Date().toISOString(),
    });
  }, [
    draftLoaded,
    photoDataUrl,
    category,
    lng,
    lat,
    barangayId,
    barangayName,
    isBarangayManuallyOverridden,
    description,
    mobileNumber,
  ]);

  // Connectivity transition toast notifications
  useEffect(() => {
    if (prevOnlineRef.current === isOnline) return;
    prevOnlineRef.current = isOnline;
    if (!isOnline) {
      toast.warning(copy.offlineToastTitle, {
        description: copy.offlineToastDesc,
      });
    } else {
      toast.success(copy.onlineToastTitle, {
        description: copy.onlineToastDesc,
      });
    }
  }, [
    isOnline,
    copy.offlineToastTitle,
    copy.offlineToastDesc,
    copy.onlineToastTitle,
    copy.onlineToastDesc,
  ]);

  const handlePinCenterChange = useCallback(
    (nextLng: number, nextLat: number) => {
      setLng(nextLng);
      setLat(nextLat);
      const detected = detectBarangayAtPoint(nextLng, nextLat);
      setIsOutOfBounds(detected === null);

      if (!isBarangayManuallyOverridden) {
        if (detected) {
          setBarangayId(detected.psgcCode);
          setBarangayName(detected.name);
        } else {
          setBarangayId(null);
          setBarangayName("");
        }
      }
    },
    [isBarangayManuallyOverridden]
  );

  const handleManualBarangaySelect = (barangay: BarangayOption) => {
    setBarangayId(barangay.psgcCode);
    setBarangayName(barangay.name);

    if (!hasUserMovedPin) {
      const center = getBarangayCenter(barangay.psgcCode);
      if (center) {
        setLng(center.lng);
        setLat(center.lat);
        setIsOutOfBounds(false);
        setIsBarangayManuallyOverridden(false);
        return;
      }
    }

    setIsBarangayManuallyOverridden(true);
  };

  const handleResetBarangayToPinned = () => {
    setIsBarangayManuallyOverridden(false);
    const detected = detectBarangayAtPoint(lng, lat);
    setIsOutOfBounds(detected === null);
    if (detected) {
      setBarangayId(detected.psgcCode);
      setBarangayName(detected.name);
    } else {
      setBarangayId(null);
      setBarangayName("");
    }
  };

  const selectedCategoryMeta = CATEGORY_CONFIG.find(
    (c) => c.value === category
  );

  const isMobileValid = mobileNumber.trim().length >= 7;
  const isFormReady =
    Boolean(photoDataUrl) &&
    Boolean(category) &&
    barangayId !== null &&
    isMobileValid;

  const canSubmit = isOnline && isFormReady;

  const resetFormAfterSubmission = async () => {
    await clearReportDraft();
    setPhotoDataUrl(null);
    setCategory("");
    setDescription("");
    setIsBarangayManuallyOverridden(false);
    setHasUserMovedPin(false);
    const detected = detectBarangayAtPoint(lng, lat);
    setIsOutOfBounds(detected === null);
    if (detected) {
      setBarangayId(detected.psgcCode);
      setBarangayName(detected.name);
    } else {
      setBarangayId(null);
      setBarangayName("");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit || !photoDataUrl || !category || barangayId === null) return;

    // 15m same-category deduplication check
    const nearby = ticketService.findNearbyDuplicate(
      deviceId,
      lng,
      lat,
      category
    );
    if (nearby) {
      setDedupMatch(nearby);
      return;
    }

    const created = ticketService.submitTicket({
      category,
      lat,
      lng,
      barangay_id: barangayId,
      barangay_name: barangayName,
      before_photo_url: photoDataUrl,
      description,
      mobile_number: mobileNumber.trim(),
      device_id: deviceId,
    });

    await resetFormAfterSubmission();
    onTicketsMutated();
    setSubmittedTicket(created);
  };

  const handleConfirmDuplicate = async () => {
    if (!dedupMatch) return;
    const targetId = dedupMatch.ticket.ticket_id;
    ticketService.upvoteTicket(deviceId, targetId);
    setDedupMatch(null);
    await resetFormAfterSubmission();
    onTicketsMutated();
    toast.success(copy.dedupSuccessToast);
    onTrackTicket(targetId);
  };

  return (
    <>
      <ScrollArea className="h-full">
        <form onSubmit={handleSubmit} className="space-y-4 px-4 py-4 pb-8">
          {/* 1. PHOTO EVIDENCE */}
          <section className="space-y-2">
            <div className="flex items-center justify-between">
              <Label className="text-[11px] font-bold tracking-wider text-slate-500">
                {copy.photoSection}
              </Label>
              <span className="text-[11px] font-medium text-slate-400">
                {copy.cameraOnly}
              </span>
            </div>
            <CameraCaptureField
              photoDataUrl={photoDataUrl}
              onCapture={setPhotoDataUrl}
              onRemove={() => setPhotoDataUrl(null)}
              titleLabel={copy.openCameraTitle}
              subtitleLabel={copy.openCameraSubtitle}
              retakeLabel={copy.retakePhoto}
              removeLabel={copy.removePhoto}
              attachedLabel={copy.photoAttached}
              tapPreviewLabel={copy.tapToPreview}
            />
          </section>

          {/* 2. ISSUE CATEGORY */}
          <section className="space-y-2">
            <div className="flex items-center justify-between">
              <Label className="text-[11px] font-bold tracking-wider text-slate-500">
                {copy.categorySection}
              </Label>
              {selectedCategoryMeta && (
                <span className="text-[11px] font-semibold text-emerald-700">
                  {copy.targetSla}: {selectedCategoryMeta.slaLabel}
                </span>
              )}
            </div>
            <Select
              value={category}
              onValueChange={(val) => setCategory(val as IssueCategory)}
            >
              <SelectTrigger className="h-11 w-full bg-white text-sm font-medium">
                <SelectValue placeholder={copy.selectCategory} />
              </SelectTrigger>
              <SelectContent>
                {CATEGORY_CONFIG.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.value}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </section>

          {/* 3. LOCATION & BARANGAY */}
          <section className="space-y-2">
            <div className="flex items-center justify-between">
              <Label className="text-[11px] font-bold tracking-wider text-slate-500">
                {copy.locationSection}
              </Label>
              <span className="font-mono text-[11px] text-slate-400">
                {lat.toFixed(4)}, {lng.toFixed(4)}
              </span>
            </div>

            <TuguegaraoHomeMap
              lng={lng}
              lat={lat}
              onCenterChange={handlePinCenterChange}
              onUserMovePin={() => setHasUserMovedPin(true)}
              onRequestFullscreen={() => setFullscreenMapOpen(true)}
              useMyLocationLabel={copy.useMyLocation}
              dragHintLabel={copy.dragMapHint}
            />

            <BarangayCombobox
              barangays={allBarangays}
              selectedBarangayId={barangayId}
              selectedBarangayName={barangayName}
              isManuallyOverridden={isBarangayManuallyOverridden}
              isOutOfBounds={isOutOfBounds}
              onManualSelect={handleManualBarangaySelect}
              onResetToPinned={handleResetBarangayToPinned}
              labels={{
                autoDetected: copy.autoDetected,
                manualOverride: copy.manualOverride,
                outsideBarangays: copy.outsideBarangays,
                selectPlaceholder: copy.selectBarangayPlaceholder,
                searchPlaceholder: copy.searchBarangayPlaceholder,
                noResults: copy.noBarangayFound,
                changeLabel: copy.changeBarangay,
                resetLabel: copy.resetToPinned,
                subtext: copy.barangaySubtext,
              }}
            />
          </section>

          {/* 4. DESCRIPTION */}
          <section className="space-y-2">
            <div className="flex items-center justify-between">
              <Label
                htmlFor="issue-description"
                className="text-[11px] font-bold tracking-wider text-slate-500"
              >
                {copy.descriptionSection}
              </Label>
              <span className="text-[11px] font-medium text-slate-400">
                {copy.optionalLabel}
              </span>
            </div>
            <Textarea
              id="issue-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={copy.descriptionPlaceholder}
              rows={3}
              className="resize-none bg-white text-sm"
            />
          </section>

          {/* 5. MOBILE NUMBER GATE */}
          <section className="space-y-2">
            <div className="flex items-center justify-between">
              <Label
                htmlFor="citizen-mobile"
                className="text-[11px] font-bold tracking-wider text-slate-500"
              >
                {copy.mobileSection}
              </Label>
              <span className="text-[11px] font-semibold text-rose-600">
                {copy.requiredLabel}
              </span>
            </div>
            <div className="relative">
              <Smartphone className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                id="citizen-mobile"
                type="tel"
                inputMode="tel"
                value={mobileNumber}
                onChange={(e) => setMobileNumber(e.target.value)}
                placeholder={copy.mobilePlaceholder}
                className="h-11 bg-white pl-9 text-sm font-medium"
              />
            </div>
            <p className="text-[11px] leading-relaxed text-slate-500">
              {copy.mobileHelper}
            </p>
          </section>

          {/* SUBMIT BUTTON */}
          <div className="pt-1">
            <Button
              type="submit"
              size="lg"
              disabled={!canSubmit}
              className="h-12 w-full rounded-xl bg-emerald-700 text-sm font-semibold text-white shadow-sm hover:bg-emerald-800 disabled:bg-slate-200 disabled:text-slate-500"
            >
              {!isOnline ? (
                <>
                  <WifiOff className="mr-2 h-4 w-4" />
                  {copy.offlineSubmitLabel}
                </>
              ) : (
                <>
                  {copy.submitReport}
                  <ArrowRight className="ml-2 h-4 w-4" />
                </>
              )}
            </Button>
          </div>
        </form>
      </ScrollArea>

      {/* FULLSCREEN MAP DRAWER */}
      <Drawer open={fullscreenMapOpen} onOpenChange={setFullscreenMapOpen}>
        <DrawerContent className="h-[92dvh] max-h-[92dvh]">
          <DrawerHeader className="border-b border-slate-100 pb-3 text-left">
            <DrawerTitle className="text-base">
              {copy.fullscreenMapTitle}
            </DrawerTitle>
            <DrawerDescription className="flex items-center gap-2 text-xs">
              <MapPin className="h-3.5 w-3.5 text-rose-600" />
              <span>
                {barangayName
                  ? barangayName
                  : copy.outsideBarangays}
              </span>
            </DrawerDescription>
          </DrawerHeader>
          <div className="min-h-0 flex-1">
            <TuguegaraoHomeMap
              isFullscreen
              lng={lng}
              lat={lat}
              onCenterChange={handlePinCenterChange}
              onUserMovePin={() => setHasUserMovedPin(true)}
              useMyLocationLabel={copy.useMyLocation}
              dragHintLabel={copy.dragMapHint}
            />
          </div>
          <DrawerFooter className="border-t border-slate-100 bg-white pt-3">
            <Button
              type="button"
              size="lg"
              onClick={() => setFullscreenMapOpen(false)}
              className="h-11 w-full bg-emerald-700 text-white hover:bg-emerald-800"
            >
              {copy.confirmPinLocation}
            </Button>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>

      {/* 15M DEDUPLICATION PROMPT */}
      <AlertDialog
        open={dedupMatch !== null}
        onOpenChange={(open) => {
          if (!open) setDedupMatch(null);
        }}
      >
        <AlertDialogContent className="max-w-[360px] rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-base">
              <ThumbsUp className="h-4 w-4 text-emerald-700" />
              {copy.dedupTitle}
            </AlertDialogTitle>
            <AlertDialogDescription className="text-xs leading-relaxed">
              {copy.dedupDesc}
            </AlertDialogDescription>
          </AlertDialogHeader>

          {dedupMatch && (
            <Card className="border-emerald-200 bg-emerald-50/50 py-0 shadow-none">
              <CardContent className="space-y-1.5 p-3 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-slate-900">
                    {dedupMatch.ticket.ticket_id}
                  </span>
                  <Badge className="bg-emerald-700 text-[10px] text-white">
                    {dedupMatch.distanceMeters} m away
                  </Badge>
                </div>
                <p className="font-medium text-slate-700">
                  {dedupMatch.ticket.category} •{" "}
                  {dedupMatch.ticket.barangay_name}
                </p>
                <p className="text-slate-600">
                  {dedupMatch.ticket.confirmation_count}{" "}
                  {dedupMatch.ticket.confirmation_count === 1
                    ? copy.citizenConfirmedSingular
                    : copy.citizensConfirmed}
                </p>
              </CardContent>
            </Card>
          )}

          <AlertDialogFooter className="flex-col gap-2 sm:flex-col">
            <AlertDialogAction
              onClick={handleConfirmDuplicate}
              className="w-full bg-emerald-700 text-white hover:bg-emerald-800"
            >
              {copy.dedupConfirmBtn}
            </AlertDialogAction>
            <AlertDialogCancel className="mt-0 w-full">
              {copy.dedupCancelBtn}
            </AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* REPORT SUBMITTED CONFIRMATION MODAL */}
      <Dialog
        open={submittedTicket !== null}
        onOpenChange={(open) => {
          if (!open) setSubmittedTicket(null);
        }}
      >
        <DialogContent className="max-w-[360px] rounded-3xl p-6 text-center">
          <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
            <CheckCircle2 className="h-7 w-7" />
          </div>
          <DialogHeader className="items-center text-center">
            <DialogTitle className="text-lg font-bold text-slate-950">
              {copy.reportSubmittedTitle}
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              {copy.reportSubmittedSubtitle}
            </DialogDescription>
          </DialogHeader>

          {submittedTicket && (
            <Card className="my-2 border-slate-200 bg-slate-50 py-0 shadow-none">
              <CardContent className="px-4 py-3.5">
                <p className="text-[10px] font-bold tracking-widest text-slate-400">
                  {copy.yourTrackingNumber}
                </p>
                <p className="mt-1 text-xl font-extrabold tracking-tight text-emerald-700">
                  {submittedTicket.ticket_id}
                </p>
                <p className="mt-1 text-xs font-medium text-slate-600">
                  Barangay: {submittedTicket.barangay_name}
                </p>
              </CardContent>
            </Card>
          )}

          <Button
            type="button"
            size="lg"
            onClick={() => {
              if (!submittedTicket) return;
              const id = submittedTicket.ticket_id;
              setSubmittedTicket(null);
              onTrackTicket(id);
            }}
            className="h-11 w-full rounded-xl bg-slate-950 text-sm font-semibold text-white hover:bg-slate-800"
          >
            {copy.trackOnReportsMap}
          </Button>
        </DialogContent>
      </Dialog>
    </>
  );
}
