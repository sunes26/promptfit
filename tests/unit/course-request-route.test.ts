// @vitest-environment node
import { beforeEach, describe, expect, it } from "vitest";
import { POST } from "@/app/api/course-requests/route";
import { resetRateLimit } from "@/lib/rate-limit";
import {
  clearSavedCourseRequests,
  containsLink,
  getSavedCourseRequests,
} from "@/lib/course-request";

function post(body: unknown, ip = "203.0.113.7"): Promise<Response> {
  return POST(
    new Request("http://localhost/api/course-requests", {
      method: "POST",
      headers: { "content-type": "application/json", "x-forwarded-for": ip },
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  );
}

const valid = { text: "엑셀 자동화를 배우고 싶어요", tools: ["ChatGPT"], source: "home" };

beforeEach(() => {
  resetRateLimit();
  clearSavedCourseRequests();
});

describe("POST /api/course-requests", () => {
  it("정상 요청은 202 와 success 만 돌려주고 저장한다", async () => {
    const res = await post(valid);
    expect(res.status).toBe(202);
    expect(await res.json()).toEqual({ success: true });
    const saved = getSavedCourseRequests();
    expect(saved).toHaveLength(1);
    expect(saved[0]).toMatchObject({ text: valid.text, source: "home", tools: ["ChatGPT"] });
    expect(JSON.stringify(saved)).not.toContain("203.0.113.7");
  });

  it("너무 짧은 글은 400", async () => {
    const res = await post({ ...valid, text: "엑셀" });
    expect(res.status).toBe(400);
    expect((await res.json()).success).toBe(false);
  });

  it("300자를 넘으면 400", async () => {
    expect((await post({ ...valid, text: "가".repeat(301) })).status).toBe(400);
  });

  it("링크가 있으면 친절한 문구로 400", async () => {
    for (const text of ["https://example.org 보세요 부탁", "www.naver.com 알려줘요 제발", "abc.kr 에서 봤어요 이거"]) {
      const res = await post({ ...valid, text });
      expect(res.status).toBe(400);
      expect((await res.json()).error.message).toContain("링크");
    }
    expect(getSavedCourseRequests()).toHaveLength(0);
  });

  it("고정 목록 밖의 도구, 6개 초과, 잘못된 source 는 400", async () => {
    expect((await post({ ...valid, tools: ["Excel"] })).status).toBe(400);
    expect(
      (await post({ ...valid, tools: ["ChatGPT", "Claude", "Gemini", "코딩 AI", "이미지·영상 AI", "잘 모르겠어요", "ChatGPT"] })).status,
    ).toBe(400);
    expect((await post({ ...valid, source: "x" })).status).toBe(400);
  });

  it("깨진 JSON 은 400", async () => {
    expect((await post("{nope")).status).toBe(400);
  });

  it("허니팟이 차 있으면 202 로 답하고 저장하지 않는다", async () => {
    const res = await post({ ...valid, website: "http://spam.example" });
    expect(res.status).toBe(202);
    expect(getSavedCourseRequests()).toHaveLength(0);
  });

  it("같은 IP 는 1시간에 3번까지, 4번째는 429 와 Retry-After", async () => {
    for (let i = 0; i < 3; i += 1) expect((await post(valid)).status).toBe(202);
    const res = await post(valid);
    expect(res.status).toBe(429);
    expect(Number(res.headers.get("retry-after"))).toBeGreaterThan(0);
    expect((await post(valid, "198.51.100.1")).status).toBe(202);
  });

  it("응답에 입력을 그대로 돌려주지 않는다", async () => {
    const res = await post({ ...valid, text: "비밀스러운문장입니다 https://x.com" });
    expect(JSON.stringify(await res.json())).not.toContain("비밀스러운문장");
  });
});

describe("containsLink", () => {
  it("일반 문장은 통과", () => {
    expect(containsLink("ChatGPT로 엑셀 정리하는 법")).toBe(false);
    expect(containsLink("PPT 만들기 2.0 버전")).toBe(false);
  });
});
