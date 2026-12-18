import { parseEnabledSites } from "./sites";

/** Injection sites offered in the picker (INJECTION_SITES=code,code,…; default all). Read per call at runtime. */
export function getEnabledSites(): string[] {
  return parseEnabledSites(process.env.INJECTION_SITES);
}
