"use client";
import { createContext, useContext } from "react";
import { SITE_CODES } from "@/lib/sites";

const Ctx = createContext<string[]>(SITE_CODES);

/** Carries the server's INJECTION_SITES to client components (no prop drilling). */
export function EnabledSitesProvider({ sites, children }: { sites: string[]; children: React.ReactNode }) {
  return <Ctx.Provider value={sites}>{children}</Ctx.Provider>;
}

export function useEnabledSites(): string[] {
  return useContext(Ctx);
}
