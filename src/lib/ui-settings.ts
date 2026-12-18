import "server-only";
/**
 * Tiny JSON settings file beside the SQLite DB (e.g. /data/ui-settings.json) for
 * UI preferences that must be changeable at runtime without a schema change or
 * a redeploy. `UI_SETTINGS_FILE` overrides the path. Reads tolerate a missing or
 * malformed file (treated as unset); writes are atomic (tmp + rename), mode 0600.
 */
import { readFileSync, writeFileSync, renameSync, mkdirSync } from "node:fs";
import path from "node:path";
import { dbFileFromDatabaseUrl } from "@/lib/documents";

export interface UiSettings {
  /** Enabled injection-site codes; absent = fall back to INJECTION_SITES env, then all. */
  enabledSites?: string[];
}

export function uiSettingsFile(): string {
  return path.resolve(process.env.UI_SETTINGS_FILE?.trim() || path.join(path.dirname(dbFileFromDatabaseUrl()), "ui-settings.json"));
}

export function readUiSettings(): UiSettings {
  try {
    const parsed: unknown = JSON.parse(readFileSync(uiSettingsFile(), "utf8"));
    if (parsed && typeof parsed === "object") {
      const sites = (parsed as { enabledSites?: unknown }).enabledSites;
      return Array.isArray(sites) ? { enabledSites: sites.filter((s): s is string => typeof s === "string") } : {};
    }
  } catch {
    /* missing or malformed → unset */
  }
  return {};
}

export function writeUiSettings(next: UiSettings): void {
  const file = uiSettingsFile();
  mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.tmp`;
  writeFileSync(tmp, JSON.stringify(next, null, 2), { mode: 0o600 });
  renameSync(tmp, file);
}
