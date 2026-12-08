import type maplibregl from "maplibre-gl";

export const OWN_REPORT_RING_IMAGE_ID = "own-report-dashed-ring";

const STAGE_PIN_SPRITES = [
  ["pending_review", "/map-pins/01-pending-128.png"],
  ["active_work", "/map-pins/02-active-128.png"],
  ["awaiting_citizen", "/map-pins/03-awaiting-citizen-128.png"],
  ["resolved", "/map-pins/04-resolved-128.png"],
  ["rejected", "/map-pins/05-rejected-128.png"],
  ["disputed", "/map-pins/06-disputed-128.png"],
] as const;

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

export async function registerMapStageSprites(
  map: maplibregl.Map
): Promise<void> {
  const stageImages = await Promise.all(
    STAGE_PIN_SPRITES.map(async ([stage, url]) => ({
      id: `stage-icon-${stage}`,
      image: await map.loadImage(url),
    }))
  );

  for (const { id, image } of stageImages) {
    if (!map.hasImage(id)) {
      map.addImage(id, image.data, { pixelRatio: 4 });
    }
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
