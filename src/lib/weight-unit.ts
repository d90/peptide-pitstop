import { parseWeightUnit, type WeightUnit } from "./units";

/** Display unit for body weights (WEIGHT_UNIT=lb|kg, default kg). Read per call at runtime. */
export function getWeightUnit(): WeightUnit {
  return parseWeightUnit(process.env.WEIGHT_UNIT);
}
