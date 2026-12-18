import { parseEnabledSites } from "./sites";
import { readUiSettings } from "./ui-settings";

/**
 * Injection sites offered in the picker. Precedence: the Settings-page choice
 * (ui-settings.json) → INJECTION_SITES env (code,code,…) → every site.
 * Read per call at runtime.
 */
export function getEnabledSites(): string[] {
  const saved = readUiSettings().enabledSites;
  return parseEnabledSites(saved ? saved.join(",") : process.env.INJECTION_SITES);
}
