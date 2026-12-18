/**
 * Injection-site rotation — pure constants and LRU suggestion.
 * No I/O. Used by LogDoseForm, AdHocLogForm, and future body-map UI.
 *
 * recentSites: ordered most-recent-first (index 0 = last used).
 * Unrecognised codes (old free-text values) are silently ignored.
 */

export interface SiteOption {
  code: string;
  label: string;
}

export const SITE_OPTIONS: SiteOption[] = [
  { code: "abdomen_L",  label: "Abdomen — Left"       },
  { code: "abdomen_R",  label: "Abdomen — Right"      },
  { code: "thigh_L",    label: "Thigh — Left"         },
  { code: "thigh_R",    label: "Thigh — Right"        },
  { code: "glute_L",    label: "Glute — Left"         },
  { code: "glute_R",    label: "Glute — Right"        },
  { code: "delt_L",     label: "Deltoid — Left"       },
  { code: "delt_R",     label: "Deltoid — Right"      },
  { code: "ventro_L",   label: "Ventroglute — Left"   },
  { code: "ventro_R",   label: "Ventroglute — Right"  },
  { code: "love_handle_L", label: "Love Handle — Left"  },
  { code: "love_handle_R", label: "Love Handle — Right" },
];

/** Ordered list of all valid site codes — matches SITE_OPTIONS order. */
export const SITE_CODES: string[] = SITE_OPTIONS.map((o) => o.code);

/**
 * Return the site code that should be pre-selected for the next injection.
 * Algorithm: LRU — pick the known site absent from recentSites, or furthest
 * back in it (highest index = least recently used).
 *
 * @param recentSites  Most-recent-first array of site codes from recent DoseLogs.
 *                     Unknown / free-text values are silently ignored.
 */
export function suggestNextSite(recentSites: string[], enabled: string[] = SITE_CODES): string {
  // Build a map: code → last-used index in recentSites (lower = more recent).
  // Codes not present in recentSites are treated as never used (Infinity).
  // Only enabled sites are candidates (see parseEnabledSites).
  const lastUsed = new Map<string, number>(enabled.map((c) => [c, Infinity]));

  for (let i = 0; i < recentSites.length; i++) {
    const code = recentSites[i];
    // Only update if this is the first (most-recent) occurrence of this code.
    if (lastUsed.has(code) && lastUsed.get(code) === Infinity) {
      lastUsed.set(code, i);
    }
  }

  // Pick the site with the highest lastUsed index (least recently used).
  // Ties broken by SITE_CODES order (stable sort preserves insertion order).
  let bestCode = enabled[0];
  let bestIndex = lastUsed.get(enabled[0])!;

  for (const code of enabled) {
    const idx = lastUsed.get(code)!;
    if (idx > bestIndex) {
      bestIndex = idx;
      bestCode = code;
    }
  }

  return bestCode;
}

// ── append to src/lib/sites.ts ─────────────────────────────────────────────

/**
 * Return which silhouette view a site code belongs to.
 * front: abdomen, delt, thigh, ventro
 * back:  glute
 */
const BACK_CODES = new Set(["glute_L", "glute_R"]);

export function zoneView(code: string): "front" | "back" {
  return BACK_CODES.has(code) ? "back" : "front";
}

/**
 * Build a map of code → rank index, where 0 = most recently used.
 * Only the *first* occurrence of each code in recentSites (most-recent-first)
 * is recorded; duplicates are ignored.
 * Unknown codes are included — the caller decides whether to filter.
 */
export function recencyRank(recentSites: string[]): Map<string, number> {
  const seen = new Map<string, number>();
  for (let i = 0; i < recentSites.length; i++) {
    const code = recentSites[i];
    if (!seen.has(code)) seen.set(code, i);
  }
  return seen;
}

/**
 * Display label for a stored injectionSite. Known codes map to SITE_OPTIONS
 * labels; legacy free text renders as-is; null/blank renders nothing (null).
 */
export function siteLabel(site: string | null | undefined): string | null {
  if (site == null || site.trim() === "") return null;
  return SITE_OPTIONS.find((o) => o.code === site)?.label ?? site;
}

/** Whole elapsed days between `then` and `now` (never negative). */
export function wholeDaysSince(then: Date, now: Date): number {
  return Math.max(0, Math.floor((now.getTime() - then.getTime()) / 86_400_000));
}

/**
 * Whole days since each site's most recent use. `logs` may be in any order;
 * rows without a site are skipped.
 */
export function recencyDaysBySite(
  logs: { injectionSite: string | null; takenAt: Date }[],
  now: Date,
): Record<string, number> {
  const latest = new Map<string, Date>();
  for (const l of logs) {
    if (!l.injectionSite) continue;
    const prev = latest.get(l.injectionSite);
    if (!prev || l.takenAt > prev) latest.set(l.injectionSite, l.takenAt);
  }
  const out: Record<string, number> = {};
  for (const [code, at] of latest) out[code] = wholeDaysSince(at, now);
  return out;
}

/** One-line "last site" text, e.g. "Abdomen — Left · 3d ago"; null if no site. */
export function lastSiteLine(site: string | null | undefined, days: number): string | null {
  const label = siteLabel(site);
  if (label == null) return null;
  return `${label} · ${days === 0 ? "today" : `${days}d ago`}`;
}

/**
 * INJECTION_SITES env (comma-separated codes) → enabled site codes, in
 * SITE_OPTIONS order. Unknown codes are ignored; empty/unset/all-unknown means
 * every site (so a typo can never leave the picker empty).
 */
export function parseEnabledSites(raw: string | null | undefined): string[] {
  const wanted = new Set((raw ?? "").split(",").map((s) => s.trim()).filter(Boolean));
  const list = SITE_CODES.filter((c) => wanted.has(c));
  return list.length > 0 ? list : SITE_CODES;
}
