import { describe, it, expect } from "vitest";
import { parseWeightUnit, kgToUnit, unitToKg, formatWeightKg, kgStrToUnitStr, unitStrToKgStr, formatStoredWeight } from "./units";

describe("parseWeightUnit", () => {
  it("defaults to kg", () => {
    expect(parseWeightUnit(undefined)).toBe("kg");
    expect(parseWeightUnit("")).toBe("kg");
    expect(parseWeightUnit("stone")).toBe("kg");
  });
  it("accepts lb in any case", () => {
    expect(parseWeightUnit("lb")).toBe("lb");
    expect(parseWeightUnit(" LB ")).toBe("lb");
  });
});

describe("conversion", () => {
  it("kg is identity", () => {
    expect(kgToUnit(80, "kg")).toBe(80);
    expect(unitToKg(80, "kg")).toBe(80);
  });
  it("converts 100 kg to ~220.46 lb", () => {
    expect(kgToUnit(100, "lb")).toBeCloseTo(220.462, 2);
  });
  it("round-trips kg → lb → kg within rounding", () => {
    for (const kg of [45.3, 80, 99.95, 143.2]) {
      expect(unitToKg(kgToUnit(kg, "lb"), "lb")).toBeCloseTo(kg, 9);
      // via a displayed 1-decimal lb value: error ≤ 0.05 lb ≈ 0.023 kg
      const shown = Number(kgToUnit(kg, "lb").toFixed(1));
      expect(Math.abs(unitToKg(shown, "lb") - kg)).toBeLessThan(0.03);
    }
  });
});

describe("formatWeightKg", () => {
  it("formats in each unit", () => {
    expect(formatWeightKg(80, "kg")).toBe("80.0 kg");
    expect(formatWeightKg(80, "lb")).toBe("176.4 lb");
    expect(formatWeightKg(0.123, "kg", 3)).toBe("0.123 kg");
  });
  it("renders a dash for missing values", () => {
    expect(formatWeightKg(null, "lb")).toBe("—");
    expect(formatWeightKg(undefined, "kg")).toBe("—");
    expect(formatWeightKg(NaN, "kg")).toBe("—");
  });
});

describe("form string helpers", () => {
  it("are identity in kg and for blank/garbage", () => {
    expect(kgStrToUnitStr("80.5", "kg")).toBe("80.5");
    expect(unitStrToKgStr("80.5", "kg")).toBe("80.5");
    expect(kgStrToUnitStr("", "lb")).toBe("");
    expect(unitStrToKgStr("abc", "lb")).toBe("abc");
  });
  it("round-trips a kg prefill through the lb field back to the same kg", () => {
    const field = kgStrToUnitStr("80.5", "lb"); // "177.47"
    expect(field).toBe("177.47");
    expect(Number(unitStrToKgStr(field, "lb"))).toBeCloseTo(80.5, 2);
  });
  it("converts a typed lb value to kg", () => {
    expect(unitStrToKgStr("180", "lb")).toBe("81.647");
  });
});

describe("formatStoredWeight", () => {
  it("converts known stored units to the display unit", () => {
    expect(formatStoredWeight(80, "kg", "lb")).toBe("176.4 lb");
    expect(formatStoredWeight("176.4", "lb", "kg")).toBe("80.0 kg");
    expect(formatStoredWeight(80, "kg", "kg")).toBe("80.0 kg");
  });
  it("shows unknown units / bad values as stored", () => {
    expect(formatStoredWeight(12, "st", "lb")).toBe("12 st");
    expect(formatStoredWeight(12, null, "lb")).toBe("12");
  });
});
