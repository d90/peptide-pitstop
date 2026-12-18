import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { mkdtempSync, rmSync, writeFileSync, readFileSync, existsSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { readUiSettings, writeUiSettings } from "./ui-settings";
import { getEnabledSites } from "./sites-config";
import { SITE_CODES } from "./sites";

let dir: string;
const saved = { f: process.env.UI_SETTINGS_FILE, s: process.env.INJECTION_SITES };
beforeEach(() => {
  dir = mkdtempSync(path.join(tmpdir(), "uiset-"));
  process.env.UI_SETTINGS_FILE = path.join(dir, "ui-settings.json");
  delete process.env.INJECTION_SITES;
});
afterEach(() => {
  rmSync(dir, { recursive: true, force: true });
  for (const [k, v] of [["UI_SETTINGS_FILE", saved.f], ["INJECTION_SITES", saved.s]] as const) {
    if (v === undefined) delete process.env[k]; else process.env[k] = v;
  }
});

describe("ui-settings file", () => {
  it("reads {} when missing or malformed", () => {
    expect(readUiSettings()).toEqual({});
    writeFileSync(process.env.UI_SETTINGS_FILE!, "{not json");
    expect(readUiSettings()).toEqual({});
  });
  it("round-trips atomically with 0600 and no tmp left behind", () => {
    writeUiSettings({ enabledSites: ["abdomen_L", "thigh_R"] });
    expect(readUiSettings()).toEqual({ enabledSites: ["abdomen_L", "thigh_R"] });
    expect(statSync(process.env.UI_SETTINGS_FILE!).mode & 0o777).toBe(0o600);
    expect(existsSync(`${process.env.UI_SETTINGS_FILE}.${process.pid}.tmp`)).toBe(false);
    expect(JSON.parse(readFileSync(process.env.UI_SETTINGS_FILE!, "utf8")).enabledSites).toHaveLength(2);
  });
});

describe("getEnabledSites precedence", () => {
  it("defaults to all", () => {
    expect(getEnabledSites()).toEqual(SITE_CODES);
  });
  it("uses the env when no saved setting", () => {
    process.env.INJECTION_SITES = "thigh_L,abdomen_R";
    expect(getEnabledSites()).toEqual(["abdomen_R", "thigh_L"]);
  });
  it("saved setting wins over env", () => {
    process.env.INJECTION_SITES = "thigh_L";
    writeUiSettings({ enabledSites: ["glute_L"] });
    expect(getEnabledSites()).toEqual(["glute_L"]);
  });
});
