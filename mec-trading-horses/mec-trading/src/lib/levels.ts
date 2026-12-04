/**
 * MEC HORSES show-jumping competition levels.
 * IDs are stable catalogue URL values and are shared by the admin forms,
 * admin horse list, public catalogue filters and horse cards.
 */
export interface HeightBand {
  id: string;
  minCm: number;
  maxCm: number;
  label: string;
}

export const HEIGHT_BANDS: HeightBand[] = [
  { id: "80-100", minCm: 80, maxCm: 100, label: "0.80–1.00 m" },
  { id: "115-120", minCm: 115, maxCm: 119, label: "1.15–1.20 m" },
  { id: "120-125", minCm: 120, maxCm: 125, label: "1.20–1.25 m" },
  { id: "130", minCm: 126, maxCm: 132, label: "1.30 m" },
  { id: "135", minCm: 133, maxCm: 137, label: "1.35 m" },
  { id: "140", minCm: 138, maxCm: 142, label: "1.40 m" },
  { id: "145", minCm: 143, maxCm: 147, label: "1.45 m" },
  { id: "150", minCm: 148, maxCm: 152, label: "1.50 m" },
  { id: "155", minCm: 153, maxCm: 157, label: "1.55 m" },
  { id: "160", minCm: 158, maxCm: 170, label: "1.60 m" }
];

/** Young horses are a separate competition category, not a height band. */
export const YOUNG_HORSE_LEVEL = { id: "young-horse", label: "Young Horse" } as const;

export const CATALOG_HEIGHT_BANDS: HeightBand[] = HEIGHT_BANDS;

export function catalogBandFor(jumpHeightCm: number): HeightBand {
  return CATALOG_HEIGHT_BANDS.find((band) => jumpHeightCm >= band.minCm && jumpHeightCm <= band.maxCm)
    ?? CATALOG_HEIGHT_BANDS[CATALOG_HEIGHT_BANDS.length - 1];
}

export function bandFor(jumpHeightCm: number): HeightBand {
  return HEIGHT_BANDS.find((band) => jumpHeightCm >= band.minCm && jumpHeightCm <= band.maxCm)
    ?? HEIGHT_BANDS[HEIGHT_BANDS.length - 1];
}

export function bandById(id: string | undefined): HeightBand | undefined {
  return HEIGHT_BANDS.find((band) => band.id === id);
}

/** 145 -> "1.45 m" */
export function formatJumpHeight(cm: number): string {
  return `${(cm / 100).toFixed(2)} m`;
}
