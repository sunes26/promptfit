// @vitest-environment node
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { mailboxKey } from "./subscribers";

describe("mailboxKey", () => {
  it("drops +tags", () => {
    expect(mailboxKey("a+news@example.com")).toBe("a@example.com");
    expect(mailboxKey("a+1+2@example.com")).toBe("a@example.com");
  });

  it("ignores dots and googlemail for Gmail only", () => {
    expect(mailboxKey("k.i.m@gmail.com")).toBe("kim@gmail.com");
    expect(mailboxKey("kim+x@googlemail.com")).toBe("kim@gmail.com");
    expect(mailboxKey("k.i.m@example.com")).toBe("k.i.m@example.com");
  });

  it("leaves plain addresses alone", () => {
    expect(mailboxKey("user@naver.com")).toBe("user@naver.com");
  });
});
