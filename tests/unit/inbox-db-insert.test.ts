// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const insert = vi.fn();
const from = vi.fn(() => ({ insert }));
let client: { from: typeof from } | null = null;
vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/admin", () => ({ createSupabaseAdminClient: () => client }));

import { saveContactMessage } from "@/lib/contact";

beforeEach(() => {
  insert.mockReset().mockResolvedValue({ error: null });
  from.mockClear();
  client = { from };
  vi.unstubAllEnvs();
});

describe("문의 저장 경로", () => {
  it("서비스 키가 있으면 contact_messages에 넣는다(빈 이메일은 null)", async () => {
    await saveContactMessage({ category: "question", replyEmail: "", body: "내용입니다 확인" });
    expect(from).toHaveBeenCalledWith("contact_messages");
    expect(insert).toHaveBeenCalledWith({ category: "question", reply_email: null, body: "내용입니다 확인" });
  });

  it("DB 오류는 위로 던진다(라우트가 고정 500 문구로 바꾼다)", async () => {
    insert.mockResolvedValue({ error: { message: "x" } });
    await expect(saveContactMessage({ category: "other", body: "내용입니다 확인" })).rejects.toBeTruthy();
  });

  it("운영에서 서비스 키가 없으면 메모리로 흘리지 않고 실패한다", async () => {
    client = null;
    vi.stubEnv("NODE_ENV", "production");
    await expect(saveContactMessage({ category: "other", body: "내용입니다 확인" })).rejects.toThrow();
  });
});
