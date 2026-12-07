import { describe, expect, it } from "vitest";
import { parseCanonicalNewsId } from "./canonical-id";

describe("parseCanonicalNewsId", () => {
  it("accepts canonical ids", () => {
    expect(parseCanonicalNewsId("1")).toBe(1);
    expect(parseCanonicalNewsId("9")).toBe(9);
    expect(parseCanonicalNewsId("10")).toBe(10);
  });
  it("rejects zero-padded duplicates and invalid input", () => {
    for (const raw of ["07", "01", "0", "100", "a", "", "1.0", "-1"]) {
      expect(parseCanonicalNewsId(raw)).toBeUndefined();
    }
  });
});
