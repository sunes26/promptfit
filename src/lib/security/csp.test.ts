import { describe, expect, it } from "vitest";
import { buildCspDirectives, buildCsp, serializeCsp } from "./csp";

describe("serializeCsp", () => {
  it("joins directives with semicolons and omits empty value lists", () => {
    expect(serializeCsp({ "default-src": ["'self'"], "upgrade-insecure-requests": [] })).toBe(
      "default-src 'self'; upgrade-insecure-requests",
    );
  });
});

describe("buildCsp", () => {
  it("production: no eval, no websocket schemes", () => {
    const v = buildCsp(true);
    expect(v).not.toContain("'unsafe-eval'");
    expect(v).not.toMatch(/\bws:/);
    expect(v).toContain("wss://*.supabase.co");
  });
  it("development: allows eval and HMR websockets", () => {
    const v = buildCsp(false);
    expect(v).toContain("'unsafe-eval'");
    expect(v).toMatch(/connect-src[^;]*\bws:/);
  });
  it("never includes reporting endpoints", () => {
    expect(Object.keys(buildCspDirectives(true))).not.toContain("report-uri");
    expect(Object.keys(buildCspDirectives(true))).not.toContain("report-to");
  });
});
