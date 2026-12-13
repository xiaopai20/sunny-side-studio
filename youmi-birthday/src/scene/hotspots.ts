/** Normalized % coordinates on the square card (0–100). */
export interface HotspotDef {
  id: string;
  left: number;
  top: number;
  width: number;
  height: number;
  idleClass?: string;
  /** bunting / balloon index for pooled reactions */
  poolIndex?: number;
}

export const BUNTING_TEXT = 'HAPPY BIRTHDAY!';

export const HOTSPOTS: HotspotDef[] = [
  { id: 'violet', left: 32, top: 18, width: 36, height: 44 },
  { id: 'crown', left: 35, top: 24, width: 28, height: 13 },
  { id: 'leaf-left', left: 31, top: 58, width: 20, height: 14, idleClass: 'idle-leaf-glint' },
  { id: 'leaf-right', left: 56, top: 57, width: 18, height: 14, idleClass: 'idle-leaf-glint' },
  { id: 'cake', left: 10, top: 37, width: 23, height: 34 },
  { id: 'balloon-0', left: 2, top: 6, width: 11, height: 12, poolIndex: 0 },
  { id: 'balloon-1', left: 10, top: 15, width: 10, height: 12, poolIndex: 1 },
  { id: 'balloon-2', left: 10, top: 30, width: 9, height: 11, poolIndex: 2 },
  { id: 'balloon-3', left: 86, top: 4, width: 12, height: 12, poolIndex: 3 },
  { id: 'balloon-4', left: 77, top: 12, width: 10, height: 12, poolIndex: 4 },
  { id: 'balloon-5', left: 71, top: 18, width: 8, height: 9, poolIndex: 5 },
  { id: 'mini-cake', left: 72, top: 44, width: 11, height: 21 },
  { id: 'dome', left: 83, top: 43, width: 12, height: 21 },
  { id: 'star', left: 68, top: 80, width: 8, height: 6 },
  { id: 'starburst-left', left: 19, top: 11, width: 12, height: 15 },
  { id: 'starburst-right', left: 82, top: 23, width: 14, height: 13 },
  { id: 'greeting', left: 29, top: 71, width: 40, height: 23 },
  { id: 'candle-0', left: 2, top: 59, width: 11, height: 19, idleClass: 'idle-flame-pulse' },
  { id: 'candle-1', left: 2, top: 75, width: 12, height: 19, idleClass: 'idle-flame-pulse' },
  { id: 'candle-2', left: 13, top: 73, width: 11, height: 14, idleClass: 'idle-flame-pulse' },
  { id: 'candle-3', left: 86, top: 59, width: 12, height: 20, idleClass: 'idle-flame-pulse' },
  { id: 'candle-4', left: 79, top: 73, width: 12, height: 15, idleClass: 'idle-flame-pulse' },
  { id: 'candle-5', left: 86, top: 83, width: 11, height: 13, idleClass: 'idle-flame-pulse' },
];

export function buntingHotspots(): HotspotDef[] {
  const left = 9;
  const top = 2;
  const width = 82;
  const height = 14;
  const chars = BUNTING_TEXT.split('');
  const step = width / chars.length;
  return chars.map((ch, i) => ({
    id: `flag-${i}`,
    left: left + i * step,
    top,
    width: step,
    height,
    poolIndex: i,
    idleClass: ch === ' ' ? undefined : undefined,
  }));
}

export function allHotspots(): HotspotDef[] {
  return [...HOTSPOTS, ...buntingHotspots()];
}

export function cutoutBackgroundStyles(
  rect: Pick<HotspotDef, 'left' | 'top' | 'width' | 'height'>,
): { size: string; position: string } {
  const sizeX = (100 / rect.width) * 100;
  const sizeY = (100 / rect.height) * 100;
  const posX = (-rect.left / rect.width) * 100;
  const posY = (-rect.top / rect.height) * 100;
  return {
    size: `${sizeX}% ${sizeY}%`,
    position: `${posX}% ${posY}%`,
  };
}