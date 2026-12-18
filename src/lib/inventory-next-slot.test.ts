import { describe, expect, it } from "vitest";
import { pickNextOpenSlot } from "./inventory";
import type { ResolvedSlot, ResolvedStatus } from "./titration/types";

const slot = (status: ResolvedStatus, value: string): ResolvedSlot => ({
  date: new Date(2026, 11, 18), time: null, phaseIndex: 0, perInjectionValue: value, perInjectionUnit: "mg",
  status, isProjected: status === "projected", matchedLogId: null, rebased: false,
});

describe("pickNextOpenSlot", () => {
  it("skips today's already-taken dose and returns the next step's dose", () => {
    expect(pickNextOpenSlot([slot("taken", "10"), slot("projected", "12.5")])?.perInjectionValue).toBe("12.5");
  });
  it("returns today's slot while it is still open", () => {
    expect(pickNextOpenSlot([slot("pending", "10"), slot("projected", "12.5")])?.perInjectionValue).toBe("10");
  });
  it("skips a skipped slot", () => {
    expect(pickNextOpenSlot([slot("skipped", "10"), slot("projected", "12.5")])?.perInjectionValue).toBe("12.5");
  });
  it("returns null when nothing is open", () => {
    expect(pickNextOpenSlot([slot("taken", "10")])).toBeNull();
    expect(pickNextOpenSlot([])).toBeNull();
  });
});
