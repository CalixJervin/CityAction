import { runTicketAction } from "@/services/runTicketAction";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ImagePlus, X } from "lucide-react";
import { toast } from "sonner";
import { BarangayCombobox } from "@/components/BarangayCombobox";
import { TuguegaraoHomeMap } from "@/components/map/TuguegaraoHomeMap";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { CATEGORY_CONFIG, TUGUEGARAO_CENTER } from "@/constants/civic";
import {
  detectBarangayAtPoint,
  getAllBarangays,
  getBarangayCenter,
} from "@/services/barangayGeoService";
import { ticketService } from "@/services/ticketService";
import type {
  BarangayOption,
  IntakeChannel,
  IssueCategory,
  Ticket,
} from "@/types/civic";

interface ProxyReportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: (ticket: Ticket) => void;
}

const PROXY_CHANNELS: Array<Exclude<IntakeChannel, "Citizen App">> = [
  "Walk-In Desk",
  "Phone Call",
  "SMS Report",
  "Radio Relay",
];

function compressAttachment(file: File): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const maxDim = 900;
      const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
      const w = Math.max(1, Math.round(img.naturalWidth * scale));
      const h = Math.max(1, Math.round(img.naturalHeight * scale));
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/jpeg", 0.78));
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

export function ProxyReportDialog({
  open,
  onOpenChange,
  onCreated,
}: ProxyReportDialogProps) {
  const allBarangays = useMemo(() => getAllBarangays(), []);

  const [channel, setChannel] =
    useState<Exclude<IntakeChannel, "Citizen App">>("Walk-In Desk");
  const [mobileNumber, setMobileNumber] = useState("");
  const [citizenName, setCitizenName] = useState("");
  const [category, setCategory] = useState<IssueCategory>("Drainage / Flooding");
  const [lng, setLng] = useState(TUGUEGARAO_CENTER[0]);
  const [lat, setLat] = useState(TUGUEGARAO_CENTER[1]);
  const [barangayId, setBarangayId] = useState<number | null>(null);
  const [barangayName, setBarangayName] = useState("");
  const [isBarangayManuallyOverridden, setIsBarangayManuallyOverridden] =
    useState(false);
  const [hasUserMovedPin, setHasUserMovedPin] = useState(false);
  const [isOutOfBounds, setIsOutOfBounds] = useState(false);
  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null);
  const [description, setDescription] = useState("");

  useEffect(() => {
    if (!open) return;
    const detected = detectBarangayAtPoint(lng, lat);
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
  }, [open, lng, lat, isBarangayManuallyOverridden]);

  const handlePinChange = useCallback(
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

  const handleManualBarangay = (bgy: BarangayOption) => {
    setBarangayId(bgy.psgcCode);
    setBarangayName(bgy.name);

    if (!hasUserMovedPin) {
      const center = getBarangayCenter(bgy.psgcCode);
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

  const handleResetBarangay = () => {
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

  const handlePhotoFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const compressed = await compressAttachment(file);
    if (compressed) setPhotoDataUrl(compressed);
    e.target.value = "";
  };

  const selectedCategoryMeta = CATEGORY_CONFIG.find(
    (c) => c.value === category
  );

  const canSubmit =
    mobileNumber.trim().length >= 7 && barangayId !== null && Boolean(category);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    return runTicketAction(async () => {
      if (!canSubmit || barangayId === null)
        return;
      const created = await ticketService.submitProxyTicket({
        intake_channel: channel,
        category,
        lat,
        lng,
        barangay_id: barangayId,
        barangay_name: barangayName,
        before_photo_url: photoDataUrl ?? undefined,
        description,
        mobile_number: mobileNumber.trim(),
        reporter_name: citizenName.trim() || undefined,
      });
      toast.success(`Report ${created.ticket_id} logged`, {
        description: `${created.category} • ${created.barangay_name} (${channel})`,
      });
      setMobileNumber("");
      setCitizenName("");
      setDescription("");
      setPhotoDataUrl(null);
      setIsBarangayManuallyOverridden(false);
      setHasUserMovedPin(false);
      onOpenChange(false);
      onCreated(created);
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92dvh] max-w-2xl overflow-y-auto p-6">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold text-slate-950">
            Log Walk-In, Phone, or SMS Report
          </DialogTitle>
          <DialogDescription className="text-xs text-slate-500">
            Record a complaint received in person, by phone call, SMS, or
            two-way radio.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-slate-700">
                How Was This Reported?
              </Label>
              <Select
                value={channel}
                onValueChange={(val) =>
                  setChannel(val as Exclude<IntakeChannel, "Citizen App">)
                }
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PROXY_CHANNELS.map((ch) => (
                    <SelectItem key={ch} value={ch}>
                      {ch}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label
                htmlFor="proxy-mobile"
                className="text-xs font-semibold text-slate-700"
              >
                Citizen Mobile Number *
              </Label>
              <Input
                id="proxy-mobile"
                type="tel"
                value={mobileNumber}
                onChange={(e) => setMobileNumber(e.target.value)}
                placeholder="0917-XXX-XXXX"
              />
            </div>

            <div className="space-y-1.5">
              <Label
                htmlFor="proxy-name"
                className="text-xs font-semibold text-slate-700"
              >
                Citizen Name (Optional)
              </Label>
              <Input
                id="proxy-name"
                value={citizenName}
                onChange={(e) => setCitizenName(e.target.value)}
                placeholder="e.g., Roberto Mendoza"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-semibold text-slate-700">
                  Issue Category *
                </Label>
                {selectedCategoryMeta && (
                  <Badge
                    variant="secondary"
                    className="h-5 bg-emerald-50 text-[10px] text-emerald-800"
                  >
                    Target: {selectedCategoryMeta.slaLabel}
                  </Badge>
                )}
              </div>
              <Select
                value={category}
                onValueChange={(val) => setCategory(val as IssueCategory)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORY_CONFIG.map((cat) => (
                    <SelectItem key={cat.value} value={cat.value}>
                      {cat.value}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Map Pin + Barangay Auto-Detection */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-semibold text-slate-700">
                Pin Location (Move map under the pin)
              </Label>
            </div>

            <TuguegaraoHomeMap
              isAdmin
              lng={lng}
              lat={lat}
              onCenterChange={handlePinChange}
              onUserMovePin={() => setHasUserMovedPin(true)}
              useMyLocationLabel="Center GPS"
              dragHintLabel="Drag map to move pin"
              className="h-[190px]"
            />

            <BarangayCombobox
              barangays={allBarangays}
              selectedBarangayId={barangayId}
              selectedBarangayName={barangayName}
              isManuallyOverridden={isBarangayManuallyOverridden}
              isOutOfBounds={isOutOfBounds}
              onManualSelect={handleManualBarangay}
              onResetToPinned={handleResetBarangay}
              labels={{
                autoDetected: "Auto-detected",
                manualOverride: "Manual override",
                outsideBarangays:
                  "Location outside mapped barangays — please select manually",
                selectPlaceholder: "Select barangay...",
                searchPlaceholder: "Search 49 barangays...",
                noResults: "No matching barangay found.",
                changeLabel: "Change",
                resetLabel: "Reset to pinned location",
                subtext: "Tuguegarao City (49 Barangays GIS)",
              }}
            />
          </div>

          {/* Optional Photo Attachment */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-semibold text-slate-700">
                Attach Photo Evidence
              </Label>
              <span className="text-[11px] text-slate-400">Optional</span>
            </div>
            {photoDataUrl ? (
              <div className="flex items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 p-2">
                <img
                  src={photoDataUrl}
                  alt="Proxy attachment"
                  className="h-14 w-20 rounded object-cover"
                />
                <div className="flex-1 text-xs text-slate-600">
                  Walk-in / SMS photo attached
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => setPhotoDataUrl(null)}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            ) : (
              <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-3 py-2.5 text-xs font-medium text-slate-600 hover:bg-slate-100">
                <ImagePlus className="h-4 w-4 text-slate-500" />
                <span>Upload photo from walk-in phone / SMS attachment</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoFile}
                  className="hidden"
                />
              </label>
            )}
          </div>

          <div className="space-y-1.5">
            <Label
              htmlFor="proxy-desc"
              className="text-xs font-semibold text-slate-700"
            >
              Issue Location & Details
            </Label>
            <Textarea
              id="proxy-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Street corner, landmark, and nature of complaint..."
            />
          </div>

          <DialogFooter className="gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={!canSubmit}
              className="bg-emerald-700 text-white hover:bg-emerald-800"
            >
              Save &amp; Open Report
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
