import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { z } from "@/lib/zod";

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return walk(path);
    return /\.(ts|tsx)$/.test(name) ? [path] : [];
  });
}

describe("zod entry (@/lib/zod)", () => {
  it("turns off zod JIT so the CSP never sees an eval probe", () => {
    expect(z.config().jitless).toBe(true);
  });

  it("is the only runtime import of 'zod' under src/", () => {
    const offenders = walk("src")
      .filter((f) => !f.replace(/\\/g, "/").endsWith("src/lib/zod.ts"))
      .filter((f) => /^import\s+\{[^}]*\}\s+from\s+"zod";/m.test(readFileSync(f, "utf8")));
    expect(offenders).toEqual([]);
  });
});
