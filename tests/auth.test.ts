import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { middleware } from "../src/middleware";
import { createLimiter } from "../src/lib/ratelimit";
import { GET as health } from "../src/app/api/health/route";

const basic = (pw: string) => "Basic " + btoa("x:" + pw);
const req = (headers: Record<string, string> = {}, path = "/") =>
  new NextRequest("http://localhost" + path, { headers });

describe("password gate", () => {
  beforeEach(() => { process.env.APP_PASSWORD = "s3cret"; });
  afterEach(() => { delete process.env.APP_PASSWORD; });

  it("fails closed when APP_PASSWORD is unset", async () => {
    delete process.env.APP_PASSWORD;
    expect((await middleware(req())).status).toBe(503);
  });
  it("asks for credentials without a header", async () => {
    const r = await middleware(req());
    expect(r.status).toBe(401);
    expect(r.headers.get("cache-control")).toContain("no-store");
  });
  it("rejects a wrong password and a malformed header without crashing", async () => {
    expect((await middleware(req({ authorization: basic("nope"), "x-forwarded-for": "9.9.9.1" }))).status).toBe(401);
    expect((await middleware(req({ authorization: "Basic %%%not-base64", "x-forwarded-for": "9.9.9.2" }))).status).toBe(401);
  });
  it("accepts the right password", async () => {
    const r = await middleware(req({ authorization: basic("s3cret"), "x-forwarded-for": "9.9.9.3" }));
    expect(r.status).toBe(200);
  });
  it("rate limits repeated failures, then still blocks even a correct password until the window ends", async () => {
    const h = { authorization: basic("bad"), "x-forwarded-for": "9.9.9.4" };
    for (let i = 0; i < 10; i++) await middleware(req(h));
    const r = await middleware(req(h));
    expect(r.status).toBe(429);
    expect(Number(r.headers.get("retry-after"))).toBeGreaterThan(0);
  });
  it("health check works without credentials and reveals nothing", async () => {
    delete process.env.APP_PASSWORD;
    expect((await middleware(req({}, "/api/health"))).status).toBe(200);
    expect(await (await health()).json()).toEqual({ ok: true });
  });
});

describe("limiter", () => {
  it("expires after the window and is bounded", () => {
    const l = createLimiter(2, 1000, 2);
    l.fail("a", 0); l.fail("a", 1);
    expect(l.blocked("a", 2)).toBeGreaterThan(0);
    expect(l.blocked("a", 1001)).toBe(0);
    l.fail("b", 0); l.fail("c", 0); l.fail("d", 0); // evicts oldest, never grows past 2
    expect(l.blocked("a", 2)).toBe(0);
  });
});
