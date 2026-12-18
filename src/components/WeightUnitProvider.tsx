"use client";
import { createContext, useContext } from "react";
import { formatStoredWeight, formatWeightKg, type WeightUnit } from "@/lib/units";

const Ctx = createContext<WeightUnit>("kg");

/** Carries the server's WEIGHT_UNIT to client components (no prop drilling). */
export function WeightUnitProvider({ unit, children }: { unit: WeightUnit; children: React.ReactNode }) {
  return <Ctx.Provider value={unit}>{children}</Ctx.Provider>;
}

export function useWeightUnit(): WeightUnit {
  return useContext(Ctx);
}

/** Leaf for server/shared components: renders a kg value in the display unit. */
export function Weight({ kg, digits = 1 }: { kg: number | null | undefined; digits?: number }) {
  return <>{formatWeightKg(kg, useWeightUnit(), digits)}</>;
}

/** Leaf for journal weights stored as (value, unit). */
export function StoredWeight({ value, unit }: { value: number | string; unit: string | null | undefined }) {
  return <>{formatStoredWeight(value, unit, useWeightUnit())}</>;
}
