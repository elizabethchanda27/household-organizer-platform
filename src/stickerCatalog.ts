// How many stickers one person can keep in the sidebar cabinet.
export const STICKER_LIMIT = 36;
export const PLACED_LIMIT = 24;
export const STICKER_SIZE = 72;
export const STICKER_MIN = 40;
export const STICKER_MAX = 220;

export function clampStickerSize(value: number): number {
  if (!Number.isFinite(value)) return STICKER_SIZE;
  return Math.min(STICKER_MAX, Math.max(STICKER_MIN, Math.round(value)));
}

// Decorations already built into the pages. Hiding one stores its id.
export const decorIds = [
  "chores-art",
  "home-polaroid",
  "home-vinyl",
  "home-star",
  "home-phones",
  "tracker-bunny",
  "postcard",
  "schedule-star",
  "expenses-star",
  "vacation-star",
  "inventory-star",
  "vote-star",
  "vote-bunny",
] as const;

export type DecorId = (typeof decorIds)[number];

export interface PlacedSticker {
  n: number;
  id: string;
  page: string;
  x: number;
  y: number;
  s: number;
}

export interface StickerBoard {
  cabinet: string[];
  placed: PlacedSticker[];
  hidden: string[];
}

const decorSet = new Set<string>(decorIds);

export function safeId(id: string): boolean {
  return Boolean(id) && id.length <= 80 && !id.includes("..") && !/[\\/]/.test(id);
}

// Drop blanks, duplicates, and anything that is not a plain image name.
export function packStickers(values: readonly string[]): string[] {
  const seen = new Set<string>();
  const packed: string[] = [];
  for (const value of values) {
    const id = value.trim();
    if (!safeId(id) || seen.has(id)) continue;
    seen.add(id);
    packed.push(id);
    if (packed.length >= STICKER_LIMIT) break;
  }
  return packed;
}

function packPlaced(values: unknown): PlacedSticker[] {
  if (!Array.isArray(values)) return [];
  const placed: PlacedSticker[] = [];
  for (const value of values) {
    if (!value || typeof value !== "object") continue;
    const row = value as Partial<PlacedSticker>;
    const id = typeof row.id === "string" ? row.id.trim() : "";
    const page = typeof row.page === "string" ? row.page : "";
    if (!safeId(id) || !page.startsWith("/") || page.length > 80) continue;
    const x = Number(row.x);
    const y = Number(row.y);
    const n = Number(row.n);
    if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(n)) continue;
    placed.push({
      n,
      id,
      page,
      x: Math.min(100, Math.max(0, x)),
      y: Math.min(100, Math.max(0, y)),
      s: clampStickerSize(Number(row.s)),
    });
    if (placed.length >= PLACED_LIMIT) break;
  }
  return placed;
}

function packHidden(values: unknown): string[] {
  if (!Array.isArray(values)) return [];
  const hidden: string[] = [];
  for (const value of values) {
    if (typeof value !== "string" || !decorSet.has(value) || hidden.includes(value)) continue;
    hidden.push(value);
  }
  return hidden;
}

// Older rows are a comma-separated cabinet list. Newer rows are this object.
export function parseBoard(raw: string | null | undefined): StickerBoard {
  const text = (raw ?? "").trim();
  if (text.startsWith("{")) {
    try {
      const data = JSON.parse(text) as { cabinet?: unknown; placed?: unknown; hidden?: unknown };
      return {
        cabinet: packStickers(Array.isArray(data.cabinet) ? data.cabinet.map(String) : []),
        placed: packPlaced(data.placed),
        hidden: packHidden(data.hidden),
      };
    } catch {
      return { cabinet: [], placed: [], hidden: [] };
    }
  }
  return { cabinet: packStickers(text.split(",")), placed: [], hidden: [] };
}

export function boardText(board: StickerBoard): string {
  return JSON.stringify({
    cabinet: packStickers(board.cabinet),
    placed: packPlaced(board.placed),
    hidden: packHidden(board.hidden),
  });
}
