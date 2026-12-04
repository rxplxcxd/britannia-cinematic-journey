/** Deterministic narrative rules; no rendering, timers, React or Three imports. */
export const SIGNATURE_TIMING = { portal: 7.5, construction: 22, departure: 14 } as const;
export const GLASS_CROSSING = 0.32;
export const DEPARTURE_DISTANCE = 190;
export const BLUEPRINT_FLOOR = -4.85;
export type Point3 = [number, number, number];
export function clamp01(value: number): number { return Math.max(0, Math.min(1, value)); }
export function smooth(value: number): number { const p = clamp01(value); return p * p * (3 - 2 * p); }
export function phase(value: number, start: number, end: number): number { return smooth((value - start) / (end - start)); }
export function mixPoint(a: Point3, b: Point3, p: number): Point3 {
  return [a[0] + (b[0] - a[0]) * p, a[1] + (b[1] - a[1]) * p, a[2] + (b[2] - a[2]) * p];
}
/** +X side of Britannia maps to an entrance facing down the yard's -Z axis. */
export function throughGlass(point: Point3, anchor: Point3, side: number): Point3 {
  return [-side * (point[2] - anchor[2]), point[1] - anchor[1] + 10, 108 + side * (point[0] - anchor[0])];
}
export function constructionState(progress: number) {
  const p = clamp01(progress);
  return {
    progress: p,
    lines: phase(p, 0, 0.2),
    steel: phase(p, 0.12, 0.29),
    plates: phase(p, 0.24, 0.64),
    decks: phase(p, 0.56, 0.82),
    details: phase(p, 0.78, 0.96),
    plan: 1 - phase(p, 0.87, 1),
  };
}
export function partWindow(name: string, order = 0): [number, number] {
  if (/Shaft|Propeller|Rudder/.test(name)) return [0.3 + Math.min(order,12) * 0.008, 0.51 + Math.min(order,12) * 0.008];
  if (/Deck_Main/.test(name)) return [0.55, 0.68];
  if (/Superstructure_Shelter|Deck_Shelter/.test(name)) return [0.62, 0.75];
  if (/Superstructure_Upper|Deck_Upper|Verandah/.test(name)) return [0.69, 0.81];
  if (/Bridge|Funnel/.test(name)) return [0.76, 0.87];
  if (/Mast/.test(name)) return [0.82, 0.93];
  return [0.87 + Math.min(order, 12) * 0.003, 0.96 + Math.min(order, 12) * 0.003];
}
export function departureState(progress: number) {
  return {
    gate: phase(progress, 0, 0.28),
    flood: phase(progress, 0.04, 0.25),
    distance: DEPARTURE_DISTANCE * phase(progress, 0.28, 1),
    wake: phase(progress, 0.28, 0.45),
  };
}