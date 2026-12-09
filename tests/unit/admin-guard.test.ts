// @vitest-environment node
import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";
import { resolveAdminContext } from "@/lib/admin/guard";

interface FakeOptions {
  user?: { id: string } | null;
  userError?: boolean;
  whoami?: unknown;
  rpcError?: boolean;
}

function fakeClient(o: FakeOptions): SupabaseClient {
  return {
    auth: {
      getUser: async () => ({
        data: { user: o.user === undefined ? { id: "u1" } : o.user },
        error: o.userError ? { message: "bad" } : null,
      }),
    },
    rpc: async (name: string) => {
      if (name !== "admin_whoami") throw new Error(`unexpected rpc ${name}`);
      return o.rpcError ? { data: null, error: { message: "x" } } : { data: o.whoami, error: null };
    },
  } as unknown as SupabaseClient;
}

const who = (role: string, extra: Record<string, unknown> = {}) => ({
  id: "u1",
  role,
  nickname: "운영자",
  email_confirmed: true,
  ...extra,
});

describe("resolveAdminContext", () => {
  it("moderator는 staff 가드를 통과한다", async () => {
    const ctx = await resolveAdminContext(fakeClient({ whoami: who("moderator") }), "moderator");
    expect(ctx).toMatchObject({ userId: "u1", role: "moderator", nickname: "운영자" });
  });

  it("moderator는 admin 가드를 통과하지 못한다", async () => {
    expect(await resolveAdminContext(fakeClient({ whoami: who("moderator") }), "admin")).toBeNull();
  });

  it("admin은 두 가드를 모두 통과한다", async () => {
    const client = fakeClient({ whoami: who("admin") });
    expect(await resolveAdminContext(client, "moderator")).not.toBeNull();
    expect(await resolveAdminContext(client, "admin")).not.toBeNull();
  });

  it("일반 회원은 통과하지 못한다", async () => {
    expect(await resolveAdminContext(fakeClient({ whoami: who("member") }), "moderator")).toBeNull();
  });

  it("이메일 인증 전 운영자는 통과하지 못한다", async () => {
    const client = fakeClient({ whoami: who("admin", { email_confirmed: false }) });
    expect(await resolveAdminContext(client, "moderator")).toBeNull();
  });

  it("비로그인·토큰 오류는 null", async () => {
    expect(await resolveAdminContext(fakeClient({ user: null }), "moderator")).toBeNull();
    expect(await resolveAdminContext(fakeClient({ userError: true }), "moderator")).toBeNull();
  });

  it("RPC 오류·모양이 다른 응답·다른 사용자 id는 null", async () => {
    expect(await resolveAdminContext(fakeClient({ rpcError: true }), "moderator")).toBeNull();
    expect(await resolveAdminContext(fakeClient({ whoami: null }), "moderator")).toBeNull();
    expect(await resolveAdminContext(fakeClient({ whoami: { role: "admin" } }), "moderator")).toBeNull();
    expect(await resolveAdminContext(fakeClient({ whoami: who("admin", { id: "other" }) }), "moderator")).toBeNull();
  });
});
