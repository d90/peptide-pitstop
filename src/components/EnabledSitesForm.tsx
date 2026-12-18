"use client";

import { Save } from "lucide-react";
import { useState } from "react";
import { updateEnabledSites } from "@/app/actions/settings";
import { SITE_OPTIONS } from "@/lib/sites";

export function EnabledSitesForm({ enabled }: { enabled: string[] }) {
  const [on, setOn] = useState<string[]>(enabled);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function toggle(code: string) {
    setSaved(false);
    setOn((cur) => (cur.includes(code) ? cur.filter((c) => c !== code) : [...cur, code]));
  }

  async function save() {
    setBusy(true); setError(null); setSaved(false);
    const res = await updateEnabledSites(on);
    setBusy(false);
    if (!res.ok) { setError(res.error); return; }
    setSaved(true);
  }

  return (
    <section className="mt-8">
      <h2 className="mb-1 text-sm font-medium text-muted">Injection sites</h2>
      <p className="mb-3 text-xs text-muted">Sites offered on the body map and used for the next-site suggestion. Past doses keep their recorded site.</p>
      <div className="grid grid-cols-2 gap-x-4 gap-y-2">
        {SITE_OPTIONS.map((o) => (
          <label key={o.code} className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={on.includes(o.code)} onChange={() => toggle(o.code)} />
            {o.label}
          </label>
        ))}
      </div>
      <div className="mt-3 flex items-center gap-3">
        <button type="button" onClick={save} disabled={busy || on.length === 0} className="inline-flex items-center gap-1.5 rounded-control bg-accent px-4 py-2 text-sm font-medium text-onAccent disabled:opacity-40">{busy ? "…" : <><Save className="h-4 w-4" aria-hidden /> Save</>}</button>
        {saved && <span className="text-xs text-ok">Saved ✓</span>}
        {error && <span className="text-xs text-danger">{error}</span>}
      </div>
    </section>
  );
}
