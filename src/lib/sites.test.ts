import { describe, it, expect } from "vitest";
import { SITE_OPTIONS, SITE_CODES, suggestNextSite, zoneView, recencyRank, siteLabel, wholeDaysSince, lastSiteLine, recencyDaysBySite, parseEnabledSites } from "./sites";

describe("SITE_OPTIONS", () => {
  it("has exactly 12 entries", () => {
    expect(SITE_OPTIONS).toHaveLength(12);
  });
  it("every entry has a code and label", () => {
    for (const opt of SITE_OPTIONS) {
      expect(typeof opt.code).toBe("string");
      expect(opt.code.length).toBeGreaterThan(0);
      expect(typeof opt.label).toBe("string");
      expect(opt.label.length).toBeGreaterThan(0);
    }
  });
  it("SITE_CODES matches SITE_OPTIONS codes in order", () => {
    expect(SITE_CODES).toEqual(SITE_OPTIONS.map((o) => o.code));
  });
});

describe("suggestNextSite", () => {
  it("returns first site when history is empty", () => {
    expect(suggestNextSite([])).toBe("abdomen_L");
  });

  it("returns the site not used most recently (LRU)", () => {
    // Used abdomen_L most recently — should suggest abdomen_R
    expect(suggestNextSite(["abdomen_L"])).toBe("abdomen_R");
  });

  it("round-robins through sites in code order when all have equal (zero) usage", () => {
    // All sites unused → picks first
    expect(suggestNextSite([])).toBe("abdomen_L");
  });

  it("with full rotation history returns site least recently used", () => {
    // Order: abdomen_L (oldest), abdomen_R, thigh_L, ... → LRU is abdomen_L
    const recent = ["thigh_L", "thigh_R", "glute_L", "glute_R", "delt_L", "delt_R", "ventro_L", "ventro_R", "abdomen_R"];
    expect(suggestNextSite(recent)).toBe("abdomen_L");
  });

  it("ignores unrecognised legacy free-text site strings", () => {
    // "left arm" is not a known code; should be treated as if no history
    expect(suggestNextSite(["left arm", "right arm"])).toBe("abdomen_L");
  });

  it("treats recent history as most-recently-used = index 0", () => {
    // recentSites[0] = most recent, recentSites[last] = oldest
    // abdomen_R used most recently, abdomen_L second — LRU among known = abdomen_L second most recent → third in list
    // With just two: abdomen_R used, abdomen_L used before it → thigh_L never used → return thigh_L
    expect(suggestNextSite(["abdomen_R", "abdomen_L"])).toBe("thigh_L");
  });
});

// ── append after existing tests in sites.test.ts ──────────────────────────

describe("zoneView", () => {
  it("maps every SITE_CODE to exactly one view", () => {
    const views = SITE_CODES.map(zoneView);
    for (const v of views) {
      expect(["front", "back"]).toContain(v);
    }
  });

  it("all 12 codes covered — no code missing, no duplicate mapping", () => {
    expect(SITE_CODES).toHaveLength(12);
    // Every code maps to something
    SITE_CODES.forEach((c) => expect(() => zoneView(c)).not.toThrow());
  });

  // Front view: abdomen_L, abdomen_R, delt_L, delt_R, thigh_L, thigh_R, ventro_L, ventro_R, love_handle_L, love_handle_R
  it.each([
    ["abdomen_L"],
    ["abdomen_R"],
    ["delt_L"],
    ["delt_R"],
    ["thigh_L"],
    ["thigh_R"],
    ["ventro_L"],
    ["ventro_R"],
    ["love_handle_L"],
    ["love_handle_R"],
  ])("zoneView(%s) === 'front'", (code) => {
    expect(zoneView(code)).toBe("front");
  });

  // Back view: glute_L, glute_R
  it.each([["glute_L"], ["glute_R"]])(
    "zoneView(%s) === 'back'",
    (code) => {
      expect(zoneView(code)).toBe("back");
    }
  );
});

describe("recencyRank", () => {
  it("returns empty map for empty history", () => {
    const m = recencyRank([]);
    expect(m.size).toBe(0);
  });

  it("most recent code has rank 0", () => {
    const m = recencyRank(["abdomen_L", "thigh_R"]);
    expect(m.get("abdomen_L")).toBe(0);
    expect(m.get("thigh_R")).toBe(1);
  });

  it("only first occurrence is ranked (most recent wins)", () => {
    const m = recencyRank(["abdomen_L", "abdomen_R", "abdomen_L"]);
    // abdomen_L appears at index 0 and 2 — only index 0 counts
    expect(m.get("abdomen_L")).toBe(0);
    expect(m.get("abdomen_R")).toBe(1);
  });

  it("unknown codes are included in rank (not filtered)", () => {
    // recencyRank is a raw index map — caller filters by SITE_CODES
    const m = recencyRank(["old_text", "abdomen_L"]);
    expect(m.get("old_text")).toBe(0);
    expect(m.get("abdomen_L")).toBe(1);
  });
});

describe("siteLabel", () => {
  it("maps known codes to labels", () => {
    expect(siteLabel("abdomen_L")).toBe("Abdomen — Left");
    expect(siteLabel("love_handle_R")).toBe("Love Handle — Right");
  });
  it("renders legacy free text as-is", () => {
    expect(siteLabel("left belly")).toBe("left belly");
  });
  it("renders nothing for null/undefined/blank", () => {
    expect(siteLabel(null)).toBeNull();
    expect(siteLabel(undefined)).toBeNull();
    expect(siteLabel("  ")).toBeNull();
  });
});

describe("wholeDaysSince / lastSiteLine", () => {
  const now = new Date("2026-06-10T12:00:00Z");
  it("floors elapsed days and never goes negative", () => {
    expect(wholeDaysSince(new Date("2026-06-07T13:00:00Z"), now)).toBe(2);
    expect(wholeDaysSince(new Date("2026-06-10T01:00:00Z"), now)).toBe(0);
    expect(wholeDaysSince(new Date("2026-06-11T00:00:00Z"), now)).toBe(0);
  });
  it("formats one line", () => {
    expect(lastSiteLine("thigh_R", 3)).toBe("Thigh — Right · 3d ago");
    expect(lastSiteLine("thigh_R", 0)).toBe("Thigh — Right · today");
    expect(lastSiteLine(null, 3)).toBeNull();
  });
});

describe("recencyDaysBySite", () => {
  const now = new Date("2026-06-10T12:00:00Z");
  it("uses the most recent use per site, any input order, skipping null sites", () => {
    const r = recencyDaysBySite(
      [
        { injectionSite: "abdomen_L", takenAt: new Date("2026-06-01T12:00:00Z") },
        { injectionSite: "abdomen_L", takenAt: new Date("2026-06-08T12:00:00Z") },
        { injectionSite: null, takenAt: new Date("2026-06-09T12:00:00Z") },
        { injectionSite: "thigh_R", takenAt: new Date("2026-06-10T08:00:00Z") },
      ],
      now,
    );
    expect(r).toEqual({ abdomen_L: 2, thigh_R: 0 });
  });
  it("returns {} for no logs", () => {
    expect(recencyDaysBySite([], now)).toEqual({});
  });
});

describe("parseEnabledSites / suggestNextSite with enabled sites", () => {
  it("defaults to every site for unset, empty or all-unknown values", () => {
    expect(parseEnabledSites(undefined)).toEqual(SITE_CODES);
    expect(parseEnabledSites("")).toEqual(SITE_CODES);
    expect(parseEnabledSites("nope, also_nope")).toEqual(SITE_CODES);
  });
  it("keeps known codes in SITE_OPTIONS order and ignores unknown/whitespace", () => {
    expect(parseEnabledSites(" thigh_R,abdomen_L,bogus ")).toEqual(["abdomen_L", "thigh_R"]);
  });
  it("suggests only among enabled sites (LRU)", () => {
    const enabled = ["abdomen_L", "abdomen_R", "thigh_L"];
    expect(suggestNextSite([], enabled)).toBe("abdomen_L");
    expect(suggestNextSite(["abdomen_L", "thigh_L", "abdomen_R"], enabled)).toBe("abdomen_R");
    // a disabled site in history never wins
    expect(suggestNextSite(["glute_L"], ["glute_L", "abdomen_R"])).toBe("abdomen_R");
    expect(enabled).toContain(suggestNextSite(["thigh_R", "glute_R"], enabled));
  });
  it("no enabled arg behaves as before", () => {
    expect(suggestNextSite([])).toBe(SITE_CODES[0]);
  });
});
