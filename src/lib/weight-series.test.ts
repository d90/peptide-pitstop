import { describe, expect, it } from "vitest";
import { dayKeyMinus, filterByDays, journalWeightPoints, mergeWeightSeries } from "./weight-series";

const at = (y: number, m: number, d: number, h = 12) => new Date(y, m - 1, d, h);

describe("journalWeightPoints", () => {
  it("converts lb to kg, keeps kg, one point per day (latest wins), ascending", () => {
    const pts = journalWeightPoints([
      { date: at(2026, 12, 18), weight: "90", weightUnit: "kg" },
      { date: at(2026, 12, 16, 9), weight: "200", weightUnit: "lb" },
      { date: at(2026, 12, 16, 20), weight: "199", weightUnit: "lb" },
    ]);
    expect(pts.map((p) => p.date)).toEqual(["2026-12-16", "2026-12-18"]);
    expect(pts[0].weightKg).toBeCloseTo(90.26, 1);
    expect(pts[1].weightKg).toBe(90);
  });
  it("skips blank, non-positive and unknown-unit rows", () => {
    expect(
      journalWeightPoints([
        { date: at(2026, 12, 1), weight: null, weightUnit: "kg" },
        { date: at(2026, 12, 2), weight: "0", weightUnit: "kg" },
        { date: at(2026, 12, 3), weight: "14", weightUnit: "st" },
        { date: at(2026, 12, 4), weight: "x", weightUnit: "kg" },
      ]),
    ).toEqual([]);
  });
});

describe("mergeWeightSeries", () => {
  it("wearable wins a shared day; others are kept in order", () => {
    const out = mergeWeightSeries(
      [{ date: "2026-12-02", weightKg: 80 }],
      [{ date: "2026-12-01", weightKg: 81 }, { date: "2026-12-02", weightKg: 99 }],
    );
    expect(out).toEqual([{ date: "2026-12-01", weightKg: 81 }, { date: "2026-12-02", weightKg: 80 }]);
  });
});

describe("filterByDays", () => {
  const pts = ["2026-11-01", "2026-12-10", "2026-12-12", "2026-12-18"].map((date) => ({ date }));
  it("keeps the last N calendar days inclusive of today", () => {
    expect(filterByDays(pts, 7, "2026-12-18").map((p) => p.date)).toEqual(["2026-12-12", "2026-12-18"]);
    expect(filterByDays(pts, 30, "2026-12-18").map((p) => p.date)).toEqual(["2026-12-10", "2026-12-12", "2026-12-18"]);
  });
  it("'all' keeps everything", () => expect(filterByDays(pts, "all", "2026-12-18")).toHaveLength(4));
  it("dayKeyMinus crosses month and year boundaries", () => {
    expect(dayKeyMinus("2027-01-02", 5)).toBe("2026-12-28");
  });
});
