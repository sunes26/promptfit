// @vitest-environment node
import { beforeEach, describe, expect, it } from "vitest";
import { POST } from "@/app/api/contact/route";
import { clearSavedContactMessages, getSavedContactMessages } from "@/lib/contact";
import { resetRateLimit } from "@/lib/rate-limit";

function post(body: unknown, ip = "203.0.113.9"): Promise<Response> {
  return POST(
    new Request("http://localhost/api/contact", {
      method: "POST",
      headers: { "content-type": "application/json", "x-forwarded-for": ip },
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  );
}

const valid = { category: "question", replyEmail: "me@example.com", body: "강의 3단계가 안 열려요" };

beforeEach(() => {
  resetRateLimit();
  clearSavedContactMessages();
});

describe("POST /api/contact", () => {
  it("정상 문의는 202 와 success 만 돌려주고 저장한다", async () => {
    const res = await post(valid);
    expect(res.status).toBe(202);
    expect(await res.json()).toEqual({ success: true });
    const saved = getSavedContactMessages();
    expect(saved).toHaveLength(1);
    expect(saved[0]).toMatchObject({ category: "question", replyEmail: "me@example.com", body: valid.body });
    expect(JSON.stringify(saved)).not.toContain("203.0.113.9");
  });

  it("이메일은 비워도 된다", async () => {
    expect((await post({ ...valid, replyEmail: "" })).status).toBe(202);
    expect(getSavedContactMessages()[0]?.replyEmail).toBeNull();
  });

  it("깨진 JSON 과 없는 분류는 400, 입력을 되돌려 주지 않는다", async () => {
    expect((await post("{oops")).status).toBe(400);
    const res = await post({ ...valid, category: "<script>x</script>" });
    expect(res.status).toBe(400);
    expect(JSON.stringify(await res.json())).not.toContain("script");
  });

  it("짧은 글, 3000자 초과, 잘못된 이메일은 400", async () => {
    expect((await post({ ...valid, body: "네" })).status).toBe(400);
    expect((await post({ ...valid, body: "가".repeat(3001) })).status).toBe(400);
    expect((await post({ ...valid, replyEmail: "not-an-email" })).status).toBe(400);
    expect(getSavedContactMessages()).toHaveLength(0);
  });

  it("숨은 칸이 차 있으면 성공처럼 답하고 저장하지 않는다", async () => {
    const res = await post({ ...valid, website: "http://spam.example" });
    expect(res.status).toBe(202);
    expect(getSavedContactMessages()).toHaveLength(0);
  });

  it("같은 IP 는 한 시간에 3번까지, 4번째는 429", async () => {
    for (let i = 0; i < 3; i += 1) expect((await post(valid)).status).toBe(202);
    const blocked = await post(valid);
    expect(blocked.status).toBe(429);
    expect(blocked.headers.get("Retry-After")).toBeTruthy();
    expect((await post(valid, "198.51.100.4")).status).toBe(202);
  });
});
