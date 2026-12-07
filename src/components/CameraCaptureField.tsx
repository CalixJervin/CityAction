import { useEffect, useRef, useState } from "react";
import { Camera, RotateCcw, X } from "lucide-react";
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
  titleLabel: string;
  subtitleLabel: string;
  retakeLabel: string;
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
  titleLabel,
  subtitleLabel,
  retakeLabel,
}: CameraCaptureFieldProps) {
  const nativeCameraInputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [liveCameraOpen, setLiveCameraOpen] = useState(false);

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
        <Card className="overflow-hidden border-emerald-200 bg-slate-950 p-0 shadow-none">
          <div className="relative aspect-[16/10] w-full">
            <img
              src={photoDataUrl}
              alt="Captured issue evidence"
              className="h-full w-full object-cover"
            />
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={handleOpenCamera}
              className="absolute right-2.5 bottom-2.5 h-8 gap-1.5 rounded-full bg-white/95 px-3 text-xs font-semibold text-slate-900 shadow"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              {retakeLabel}
            </Button>
          </div>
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
          className="cursor-pointer border-2 border-dashed border-emerald-200 bg-emerald-50/40 py-0 transition-colors hover:border-emerald-400 hover:bg-emerald-50/70 active:scale-[0.99]"
        >
          <CardContent className="flex flex-col items-center justify-center px-4 py-6 text-center">
            <div className="mb-2.5 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-600 text-white shadow-sm">
              <Camera className="h-5 w-5" />
            </div>
            <p className="text-sm font-semibold text-slate-900">{titleLabel}</p>
            <p className="mt-0.5 text-xs text-slate-500">{subtitleLabel}</p>
          </CardContent>
        </Card>
      )}

      <Dialog
        open={liveCameraOpen}
        onOpenChange={(open) => {
          if (!open) {
            stopStream();
            setLiveCameraOpen(false);
          }
        }}
      >
        <DialogContent className="max-w-sm overflow-hidden p-0">
          <DialogHeader className="px-4 pt-4 pb-2">
            <DialogTitle className="text-base">{titleLabel}</DialogTitle>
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
