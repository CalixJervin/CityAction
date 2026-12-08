import { useEffect, useRef, useState } from "react";
import { Camera, Maximize2, RotateCcw, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface CameraCaptureFieldProps {
  photoDataUrl: string | null;
  onCapture: (dataUrl: string) => void;
  onRemove?: () => void;
  titleLabel: string;
  subtitleLabel?: string;
  retakeLabel: string;
  removeLabel?: string;
  attachedLabel?: string;
  tapPreviewLabel?: string;
  compact?: boolean;
}

function compressImageToDataUrl(
  source: CanvasImageSource,
  width: number,
  height: number
): string {
  const maxDim = 1024;
  const scale = Math.min(1, maxDim / Math.max(width, height));
  const targetW = Math.max(1, Math.round(width * scale));
  const targetH = Math.max(1, Math.round(height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";
  ctx.drawImage(source, 0, 0, targetW, targetH);
  return canvas.toDataURL("image/jpeg", 0.78);
}

export function CameraCaptureField({
  photoDataUrl,
  onCapture,
  onRemove,
  titleLabel,
  subtitleLabel,
  retakeLabel,
  removeLabel = "Remove",
  attachedLabel = "Photo Evidence Captured",
  tapPreviewLabel = "Tap thumbnail to inspect",
  compact = false,
}: CameraCaptureFieldProps) {
  const nativeCameraInputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [liveCameraOpen, setLiveCameraOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);

  const stopStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  };

  useEffect(() => {
    return () => stopStream();
  }, []);

  const handleOpenCamera = async () => {
    // Prefer direct live camera stream; fall back to native capture="environment" input
    if (navigator.mediaDevices?.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" } },
          audio: false,
        });
        streamRef.current = stream;
        setLiveCameraOpen(true);
        requestAnimationFrame(() => {
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
          }
        });
        return;
      } catch {
        stopStream();
      }
    }
    nativeCameraInputRef.current?.click();
  };

  const handleSnapLiveFrame = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) return;
    const dataUrl = compressImageToDataUrl(
      video,
      video.videoWidth,
      video.videoHeight
    );
    if (dataUrl) onCapture(dataUrl);
    stopStream();
    setLiveCameraOpen(false);
  };

  const handleNativeCapture = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      const dataUrl = compressImageToDataUrl(
        img,
        img.naturalWidth,
        img.naturalHeight
      );
      URL.revokeObjectURL(objectUrl);
      if (dataUrl) onCapture(dataUrl);
    };
    img.src = objectUrl;
    e.target.value = "";
  };

  return (
    <>
      {/* Strictly camera-only input: capture="environment" */}
      <input
        ref={nativeCameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleNativeCapture}
        className="hidden"
      />

      {photoDataUrl ? (
        <Card className="overflow-hidden border-emerald-200 bg-white py-0 shadow-none">
          <CardContent className="flex items-center gap-3 p-2.5">
            <button
              type="button"
              onClick={() => setPreviewOpen(true)}
              className="group relative h-[72px] w-24 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-900"
              aria-label={tapPreviewLabel}
            >
              <img
                src={photoDataUrl}
                alt="Captured issue evidence"
                className="h-full w-full object-cover"
              />
              <span className="absolute right-1 bottom-1 flex h-5 w-5 items-center justify-center rounded bg-slate-950/70 text-white">
                <Maximize2 className="h-3 w-3" />
              </span>
            </button>

            <div className="min-w-0 flex-1 space-y-2">
              <div>
                <p className="truncate text-xs font-semibold text-slate-900">
                  {attachedLabel}
                </p>
                <p className="truncate text-[11px] text-slate-500">
                  {tapPreviewLabel}
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={handleOpenCamera}
                  className="h-7 gap-1 px-2.5 text-[11px] font-semibold text-slate-800"
                >
                  <RotateCcw className="h-3 w-3" />
                  {retakeLabel}
                </Button>
                {onRemove && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={onRemove}
                    className="h-7 gap-1 border-rose-200 px-2.5 text-[11px] font-semibold text-rose-700 hover:bg-rose-50 hover:text-rose-800"
                  >
                    <Trash2 className="h-3 w-3" />
                    {removeLabel}
                  </Button>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card
          onClick={handleOpenCamera}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              handleOpenCamera();
            }
          }}
          className="cursor-pointer border-2 border-dashed border-emerald-300/80 bg-emerald-50/40 py-0 shadow-none transition-colors hover:border-emerald-500 hover:bg-emerald-50/75 active:scale-[0.99]"
        >
          {compact ? (
            <CardContent className="flex items-center justify-center gap-2.5 px-4 py-4">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-700 text-white shadow-2xs">
                <Camera className="h-4 w-4" />
              </div>
              <span className="text-sm font-semibold text-emerald-900">
                {titleLabel}
              </span>
            </CardContent>
          ) : (
            <CardContent className="flex flex-col items-center justify-center px-4 py-6 text-center">
              <div className="mb-2.5 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-600 text-white shadow-sm">
                <Camera className="h-5 w-5" />
              </div>
              <p className="text-sm font-semibold text-slate-900">
                {titleLabel}
              </p>
              {subtitleLabel && (
                <p className="mt-0.5 text-xs text-slate-500">{subtitleLabel}</p>
              )}
            </CardContent>
          )}
        </Card>
      )}

      {/* Full-size preview dialog when tapping the compact thumbnail */}
      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="max-w-sm overflow-hidden p-0">
          <DialogHeader className="px-4 pt-4 pb-2">
            <DialogTitle className="text-sm">{attachedLabel}</DialogTitle>
          </DialogHeader>
          {photoDataUrl && (
            <div className="max-h-[65dvh] w-full overflow-hidden bg-slate-950">
              <img
                src={photoDataUrl}
                alt="Captured issue evidence preview"
                className="h-full w-full object-contain"
              />
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog
        open={liveCameraOpen}
        onOpenChange={(open) => {
          if (!open) {
            stopStream();
            setLiveCameraOpen(false);
          }
        }}
      >
        {/* Full-size preview dialog when tapping the compact thumbnail */}
      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="max-w-sm overflow-hidden p-0">
          <DialogHeader className="px-4 pt-4 pb-2">
            <DialogTitle className="text-sm">{attachedLabel}</DialogTitle>
          </DialogHeader>
          {photoDataUrl && (
            <div className="max-h-[65dvh] w-full overflow-hidden bg-slate-950">
              <img
                src={photoDataUrl}
                alt="Captured issue evidence preview"
                className="h-full w-full object-contain"
              />
            </div>
          )}
        </DialogContent>
      </Dialog>

      <DialogContent className="max-w-sm overflow-hidden p-0">
          {/* Full-size preview dialog when tapping the compact thumbnail */}
      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="max-w-sm overflow-hidden p-0">
          <DialogHeader className="px-4 pt-4 pb-2">
            <DialogTitle className="text-sm">{attachedLabel}</DialogTitle>
          </DialogHeader>
          {photoDataUrl && (
            <div className="max-h-[65dvh] w-full overflow-hidden bg-slate-950">
              <img
                src={photoDataUrl}
                alt="Captured issue evidence preview"
                className="h-full w-full object-contain"
              />
            </div>
          )}
        </DialogContent>
      </Dialog>

      <DialogHeader className="px-4 pt-4 pb-2">
            {/* Full-size preview dialog when tapping the compact thumbnail */}
      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="max-w-sm overflow-hidden p-0">
          <DialogHeader className="px-4 pt-4 pb-2">
            <DialogTitle className="text-sm">{attachedLabel}</DialogTitle>
          </DialogHeader>
          {photoDataUrl && (
            <div className="max-h-[65dvh] w-full overflow-hidden bg-slate-950">
              <img
                src={photoDataUrl}
                alt="Captured issue evidence preview"
                className="h-full w-full object-contain"
              />
            </div>
          )}
        </DialogContent>
      </Dialog>

      <DialogTitle className="text-base">{titleLabel}</DialogTitle>
            {/* Full-size preview dialog when tapping the compact thumbnail */}
      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="max-w-sm overflow-hidden p-0">
          <DialogHeader className="px-4 pt-4 pb-2">
            <DialogTitle className="text-sm">{attachedLabel}</DialogTitle>
          </DialogHeader>
          {photoDataUrl && (
            <div className="max-h-[65dvh] w-full overflow-hidden bg-slate-950">
              <img
                src={photoDataUrl}
                alt="Captured issue evidence preview"
                className="h-full w-full object-contain"
              />
            </div>
          )}
        </DialogContent>
      </Dialog>

      <DialogDescription className="text-xs">
              {subtitleLabel}
            </DialogDescription>
          </DialogHeader>
          <div className="relative aspect-[4/3] w-full bg-black">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="h-full w-full object-cover"
            />
          </div>
          <div className="flex items-center justify-between gap-2 p-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                stopStream();
                setLiveCameraOpen(false);
              }}
            >
              <X className="mr-1.5 h-4 w-4" />
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleSnapLiveFrame}
              className="flex-1 bg-emerald-700 hover:bg-emerald-800"
            >
              <Camera className="mr-1.5 h-4 w-4" />
              Capture Photo
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
