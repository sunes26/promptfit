import { describe, expect, it } from "vitest";
import { isStaffWhoAmI } from "./whoami";

const base = { id: "u1", role: "admin", nickname: "n", email_confirmed: true };

describe("isStaffWhoAmI", () => {
  it("admin·moderator + 이메일 인증 + 같은 사용자일 때만 true", () => {
    expect(isStaffWhoAmI(base, "u1")).toBe(true);
    expect(isStaffWhoAmI({ ...base, role: "moderator" }, "u1")).toBe(true);
  });
  it("member·알 수 없는 role은 false", () => {
    expect(isStaffWhoAmI({ ...base, role: "member" }, "u1")).toBe(false);
    expect(isStaffWhoAmI({ ...base, role: "superuser" }, "u1")).toBe(false);
  });
  it("이메일 미인증·다른 사용자·빈 사용자 id는 false", () => {
    expect(isStaffWhoAmI({ ...base, email_confirmed: false }, "u1")).toBe(false);
    expect(isStaffWhoAmI(base, "u2")).toBe(false);
    expect(isStaffWhoAmI(base, "")).toBe(false);
  });
  it("null·문자열·undefined 같은 모양이 틀린 값은 false", () => {
    for (const bad of [null, undefined, "admin", 1, []]) expect(isStaffWhoAmI(bad, "u1")).toBe(false);
  });
});
