/**
 * Pure helpers for the weight chart: turn manually-logged journal weights into
 * the same `WeightPoint` series the wearable chart uses (always kg), merge the
 * two, and cut a window by calendar days. No I/O.
 */
import type { WeightPoint } from "@/lib/wearable-series";
import { unitToKg } from "@/lib/units";

export interface JournalWeightRow {
  date: Date;
  weight?: number | string | { toString(): string } | null;
  weightUnit?: string | null;
}

/** Local-getter day key, the same bucketing the journal page uses. */
export function localDayKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Day key `days` before `key` ("YYYY-MM-DD"). */
export function dayKeyMinus(key: string, days: number): string {
  const [y, m, d] = key.split("-").map(Number);
  return localDayKey(new Date(y, m - 1, d - days));
}

/**
 * Journal weights → kg points, ascending, one per day (the latest entry that
 * day wins). Rows with no weight, a non-positive weight, or a unit other than
 * kg/lb are skipped — never guessed.
 */
export function journalWeightPoints(rows: readonly JournalWeightRow[]): WeightPoint[] {
  const byDay = new Map<string, { t: number; kg: number }>();
  for (const r of rows) {
    if (r.weight == null) continue;
    const n = Number(r.weight.toString());
    const u = r.weightUnit?.trim().toLowerCase();
    if (!Number.isFinite(n) || n <= 0 || (u !== "kg" && u !== "lb")) continue;
    const kg = u === "lb" ? unitToKg(n, "lb") : n;
    const key = localDayKey(r.date);
    const t = r.date.getTime();
    const prev = byDay.get(key);
    if (!prev || t >= prev.t) byDay.set(key, { t, kg });
  }
  return [...byDay.entries()]
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([date, { kg }]) => ({ date, weightKg: kg }));
}

/** Wearable weight wins on a day both have; otherwise take whichever exists. Ascending. */
export function mergeWeightSeries(wearable: readonly WeightPoint[], manual: readonly WeightPoint[]): WeightPoint[] {
  const days = new Map<string, WeightPoint>();
  for (const p of manual) days.set(p.date, p);
  for (const p of wearable) days.set(p.date, p);
  return [...days.values()].sort((a, b) => (a.date < b.date ? -1 : 1));
}

/** Keep points within the last `days` calendar days of `todayKey` (inclusive); "all" keeps everything. */
export function filterByDays<T extends { date: string }>(points: readonly T[], days: number | "all", todayKey: string): T[] {
  if (days === "all") return [...points];
  const from = dayKeyMinus(todayKey, days - 1);
  return points.filter((p) => p.date >= from && p.date <= todayKey);
}
