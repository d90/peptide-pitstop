import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

vi.mock("@/lib/db", () => ({ prisma: {} }));
vi.mock("@/lib/enrichment/scrape-core", () => ({ scrapeAll: vi.fn() }));

import { POST } from "./route";

const req = (auth?: string) =>
  new Request("http://localhost/api/enrichment/refresh", {
    method: "POST",
    headers: auth ? { authorization: auth } : {},
  }) as unknown as Parameters<typeof POST>[0];

describe("POST /api/enrichment/refresh auth", () => {
  const saved = { t: process.env.ENRICHMENT_REFRESH_TOKEN, a: process.env.AUTH_SECRET };
  beforeEach(() => {
    delete process.env.ENRICHMENT_REFRESH_TOKEN;
    process.env.AUTH_SECRET = "jwt-signing-key-for-test";
  });
  afterEach(() => {
    if (saved.t === undefined) delete process.env.ENRICHMENT_REFRESH_TOKEN; else process.env.ENRICHMENT_REFRESH_TOKEN = saved.t;
    if (saved.a === undefined) delete process.env.AUTH_SECRET; else process.env.AUTH_SECRET = saved.a;
  });

  it("is disabled (503) when ENRICHMENT_REFRESH_TOKEN is unset, even if AUTH_SECRET is set and presented", async () => {
    const res = await POST(req("Bearer jwt-signing-key-for-test"));
    expect(res.status).toBe(503);
  });

  it("rejects a wrong or missing bearer token (401) when configured", async () => {
    process.env.ENRICHMENT_REFRESH_TOKEN = "refresh-token-for-test";
    expect((await POST(req("Bearer nope"))).status).toBe(401);
    expect((await POST(req())).status).toBe(401);
    expect((await POST(req("Bearer jwt-signing-key-for-test"))).status).toBe(401);
  });
});
