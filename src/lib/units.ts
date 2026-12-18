/**
 * Body-weight display units. Storage is ALWAYS kg; this only converts at the
 * edges (display + input). Pure — no I/O. Not for kg/m² (indices) or kcal/kg.
 */
export type WeightUnit = "kg" | "lb";

export const LB_PER_KG = 2.2046226218;

/** Server env WEIGHT_UNIT → unit. Anything but "lb" (any case) is kg. */
export function parseWeightUnit(raw: string | null | undefined): WeightUnit {
  return raw?.trim().toLowerCase() === "lb" ? "lb" : "kg";
}

export function kgToUnit(kg: number, unit: WeightUnit): number {
  return unit === "lb" ? kg * LB_PER_KG : kg;
}

/** Inverse of kgToUnit — convert a user-entered value to kg for storage. */
export function unitToKg(value: number, unit: WeightUnit): number {
  return unit === "lb" ? value / LB_PER_KG : value;
}

/** "176.4 lb" / "80.0 kg". Null/NaN → "—". */
export function formatWeightKg(kg: number | null | undefined, unit: WeightUnit, digits = 1): string {
  if (kg == null || Number.isNaN(kg)) return "—";
  return `${kgToUnit(kg, unit).toFixed(digits)} ${unit}`;
}

/** Form-field prefill: a kg numeric string → display-unit string (blank/non-numeric pass through). */
export function kgStrToUnitStr(s: string, unit: WeightUnit, digits = 2): string {
  if (unit === "kg" || s.trim() === "" || !Number.isFinite(Number(s))) return s;
  return kgToUnit(Number(s), unit).toFixed(digits);
}

/** Form submit: a display-unit numeric string → kg string for storage (blank/non-numeric pass through so server validation reports them). */
export function unitStrToKgStr(s: string, unit: WeightUnit): string {
  if (unit === "kg" || s.trim() === "" || !Number.isFinite(Number(s))) return s;
  return unitToKg(Number(s), unit).toFixed(3);
}

/**
 * Journal weights are stored as (value, unit). Convert a stored pair to the
 * display unit when the stored unit is a known kg/lb; otherwise show as stored.
 */
export function formatStoredWeight(value: number | string, storedUnit: string | null | undefined, display: WeightUnit, digits = 1): string {
  const n = Number(value);
  const u = storedUnit?.trim().toLowerCase();
  if (!Number.isFinite(n) || (u !== "kg" && u !== "lb")) return `${value} ${storedUnit ?? ""}`.trim();
  const kg = u === "lb" ? unitToKg(n, "lb") : n;
  return formatWeightKg(kg, display, digits);
}
