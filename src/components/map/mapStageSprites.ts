import type maplibregl from "maplibre-gl";
import type { MapVisualStage } from "@/constants/civic";

export const OWN_REPORT_RING_IMAGE_ID = "own-report-dashed-ring";

function createCanvas(width: number, height: number): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
} {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("2D canvas context unavailable for MapLibre sprites");
  }
  return { canvas, ctx };
}

function addCanvasImage(
  map: maplibregl.Map,
  id: string,
  canvas: HTMLCanvasElement,
  ctx: CanvasRenderingContext2D
): void {
  if (map.hasImage(id)) return;
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
  map.addImage(id, data, { pixelRatio: 2 });
}

function drawStageIcon(stage: MapVisualStage, ctx: CanvasRenderingContext2D): void {
  ctx.strokeStyle = "#ffffff";
  ctx.fillStyle = "#ffffff";
  ctx.lineWidth = 3.2;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  switch (stage) {
    case "pending_review": {
      // Crisp clock icon matching reference legend
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(24, 24, 11, 0, Math.PI * 2);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(24, 17.5);
      ctx.lineTo(24, 24.2);
      ctx.lineTo(28.8, 27);
      ctx.stroke();
      break;
    }

    case "active_work": {
      // Classic diagonal repair wrench icon matching reference legend
      ctx.save();
      ctx.translate(24, 24);
      ctx.rotate(-Math.PI / 4);

      // Handle shaft
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.roundRect(-12.5, -2.5, 16, 5, 2.5);
      ctx.fill();

      // Open wrench head on the right
      ctx.beginPath();
      ctx.arc(6.5, 0, 6.2, 0.58, Math.PI * 2 - 0.58, false);
      ctx.lineTo(5.5, -2.2);
      ctx.lineTo(9.5, -2.2);
      ctx.lineTo(9.5, 2.2);
      ctx.lineTo(5.5, 2.2);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      break;
    }

    case "awaiting_citizen": {
      // Filled camera silhouette + dark/clear lens ring matching reference legend
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(12.5, 18.2, 23, 15.5, 3.2);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(18.5, 18.2);
      ctx.lineTo(20.6, 14.8);
      ctx.lineTo(27.4, 14.8);
      ctx.lineTo(29.5, 18.2);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(24, 26, 4.2, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }

    case "resolved": {
      // Checkmark icon inside 48x48 canvas
      ctx.lineWidth = 3.6;
      ctx.beginPath();
      ctx.moveTo(16, 24.5);
      ctx.lineTo(21.5, 30);
      ctx.lineTo(32.5, 18.5);
      ctx.stroke();
      break;
    }

    case "rejected": {
      // X mark inside 48x48 canvas
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(17.5, 17.5);
      ctx.lineTo(30.5, 30.5);
      ctx.moveTo(30.5, 17.5);
      ctx.lineTo(17.5, 30.5);
      ctx.stroke();
      break;
    }

    case "disputed": {
      // Alert triangle + exclamation mark inside 48x48 canvas
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(24, 14.5);
      ctx.lineTo(34, 32);
      ctx.lineTo(14, 32);
      ctx.closePath();
      ctx.stroke();

      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(24, 21);
      ctx.lineTo(24, 25.5);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(24, 29, 1.35, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
  }
}

export function registerMapStageSprites(map: maplibregl.Map): void {
  const stages: MapVisualStage[] = [
    "pending_review",
    "active_work",
    "awaiting_citizen",
    "resolved",
    "rejected",
    "disputed",
  ];

  for (const stage of stages) {
    const { canvas, ctx } = createCanvas(48, 48);
    drawStageIcon(stage, ctx);
    addCanvasImage(map, `stage-icon-${stage}`, canvas, ctx);
  }

  // Own-report outer dashed ring (76x76 at 2x -> 38x38 logical px)
  const { canvas: ringCanvas, ctx: ringCtx } = createCanvas(76, 76);
  ringCtx.beginPath();
  ringCtx.arc(38, 38, 30, 0, Math.PI * 2);
  ringCtx.strokeStyle = "#ffffff";
  ringCtx.lineWidth = 7.5;
  ringCtx.setLineDash([8, 6]);
  ringCtx.stroke();

  ringCtx.beginPath();
  ringCtx.arc(38, 38, 30, 0, Math.PI * 2);
  ringCtx.strokeStyle = "#0f172a";
  ringCtx.lineWidth = 4.2;
  ringCtx.setLineDash([8, 6]);
  ringCtx.stroke();
  addCanvasImage(map, OWN_REPORT_RING_IMAGE_ID, ringCanvas, ringCtx);
}

export function getConfirmBadgeImageId(count: number): string {
  const capped = Math.max(1, Math.min(99, Math.round(count)));
  return `confirm-badge-${capped}`;
}

/**
 * Generates crisp corner pill sprites for integer confirmation counts so badge
 * text and pill border stay locked to map coordinates with zero font-glyph dependency.
 */
export function ensureConfirmationBadgeSprites(
  map: maplibregl.Map,
  counts: number[]
): void {
  const unique = new Set(
    counts.map((n) => Math.max(1, Math.min(99, Math.round(n))))
  );

  for (const value of unique) {
    const id = getConfirmBadgeImageId(value);
    if (map.hasImage(id)) continue;

    const label = value >= 99 ? "99+" : String(value);
    const width = label.length >= 3 ? 46 : label.length === 2 ? 38 : 32;
    const height = 32;
    const { canvas, ctx } = createCanvas(width, height);

    const radius = height / 2 - 2;
    ctx.beginPath();
    ctx.roundRect(2, 2, width - 4, height - 4, radius);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = "#475569";
    ctx.stroke();

    ctx.fillStyle = "#0f172a";
    ctx.font = "700 17px Inter, system-ui, -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, width / 2, height / 2 + 0.5);

    addCanvasImage(map, id, canvas, ctx);
  }
}

export function getRecurrenceCountImageId(count: number): string {
  const capped = Math.max(2, Math.min(99, Math.round(count)));
  return `recurrence-count-${capped}`;
}

export function ensureRecurrenceCountSprites(
  map: maplibregl.Map,
  counts: number[]
): void {
  const unique = new Set(
    counts.map((n) => Math.max(2, Math.min(99, Math.round(n))))
  );
  for (const value of unique) {
    const id = getRecurrenceCountImageId(value);
    if (map.hasImage(id)) continue;

    const label = value >= 99 ? "99+" : String(value);
    const { canvas, ctx } = createCanvas(40, 40);
    ctx.fillStyle = "#ffffff";
    ctx.font = "700 20px Inter, system-ui, -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, 20, 20.5);
    addCanvasImage(map, id, canvas, ctx);
  }
}
