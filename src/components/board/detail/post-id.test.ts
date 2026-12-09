import { describe, expect, it } from "vitest";
import { parseBoardPostId } from "./post-id";

describe("parseBoardPostId", () => {
  it("accepts 1 to 6 digit canonical ids", () => {
    expect(parseBoardPostId("1")).toBe(1);
    expect(parseBoardPostId("42")).toBe(42);
    expect(parseBoardPostId("999999")).toBe(999999);
  });

  it.each(["", "0", "007", "1234567", "-1", "1.5", "1e3", "abc", " 12", "12 ", "１２", "0x10", "12/"])(
    "rejects %j",
    (raw) => {
      expect(parseBoardPostId(raw)).toBeUndefined();
    },
  );
});
