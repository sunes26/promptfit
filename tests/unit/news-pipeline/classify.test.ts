// @vitest-environment node
import { describe, expect, it } from "vitest";
import { classify } from "../../../scripts/news-pipeline/classify";
import { W49_CANDIDATES } from "../../../scripts/news-pipeline/fixtures/w49-candidates";
import { cand } from "./helpers";

describe("classify: category", () => {
  it("모델명+버전은 new-tech", () => {
    expect(classify(W49_CANDIDATES.qwen).category).toBe("new-tech");
    expect(classify(W49_CANDIDATES.medgemma).category).toBe("new-tech");
  });
  it("API 기능 공개는 product, 고객 사례 URL은 case", () => {
    expect(classify(W49_CANDIDATES.geminiApi).category).toBe("product");
    expect(classify(W49_CANDIDATES.sierra).category).toBe("case");
  });
  it("가이드는 tip, 인수·투자는 industry, 규제는 society", () => {
    expect(classify(cand({ title: "A beginner guide to writing prompts" })).category).toBe("tip");
    expect(classify(cand({ title: "Startup raises $200M funding round" })).category).toBe("industry");
    expect(classify(cand({ title: "EU passes new AI Act amendments" })).category).toBe("society");
  });
  it("code 종류는 tool, 판정 못 하면 unknown", () => {
    expect(classify(cand({ kind: "code", tier: 3, title: "owner/repo", url: "https://github.com/owner/repo" })).category).toBe("tool");
    expect(classify(W49_CANDIDATES.hnOpinion).category).toBe("unknown");
  });
  it("'Top 10'·'November 2026' 같은 숫자는 모델 버전으로 보지 않는다", () => {
    expect(classify(cand({ title: "Top 10 things in November 2026" })).category).not.toBe("new-tech");
  });
});

describe("classify: promo_type", () => {
  it("고객 사례: URL 경로와 제목 패턴", () => {
    expect(classify(W49_CANDIDATES.sierra).promoType).toBe("customer-story");
    expect(classify(cand({ url: "https://x.com/a", title: "How Acme uses Claude to cut support time" })).promoType).toBe("customer-story");
    expect(classify(cand({ url: "https://x.com/case-studies/acme", title: "Acme" })).promoType).toBe("customer-story");
  });
  it("월간 요약은 recap, 행사·채용은 event, 제휴는 partnership", () => {
    expect(classify(W49_CANDIDATES.googleRecap).promoType).toBe("recap");
    expect(classify(cand({ title: "Join us for our webinar" })).promoType).toBe("event");
    expect(classify(cand({ title: "We're hiring researchers" })).promoType).toBe("event");
    expect(classify(cand({ title: "Acme announces partnership with Beta" })).promoType).toBe("partnership");
  });
  it("커뮤니티 에세이는 opinion, 출시 동사·저장소·Show HN은 아님", () => {
    expect(classify(W49_CANDIDATES.hnOpinion).promoType).toBe("opinion");
    const c = (title: string, url = "https://blog.test/x") => cand({ kind: "community", tier: 3, title, url });
    expect(classify(c("Introducing Foo 2")).promoType).toBe("none");
    expect(classify(c("Show HN: my tool")).promoType).toBe("none");
    expect(classify(c("Some repo", "https://github.com/a/b")).promoType).toBe("none");
    expect(classify(cand({ title: "Intellectual Debt After Generative AI" })).promoType).toBe("none");
  });
});

describe("classify: depth, company, korea", () => {
  it("저수준 개발자 글만 developer-low-level", () => {
    expect(classify(W49_CANDIDATES.nvidiaKernel).depth).toBe("developer-low-level");
    expect(classify(W49_CANDIDATES.geminiApi).depth).toBe("general");
    expect(classify(cand({ title: "Prompt guide for beginners" })).depth).toBe("practitioner");
    expect(classify(cand({ title: "We propose a method", summaryRaw: "see arxiv" })).depth).toBe("research");
  });
  it("회사: 소스 설정값 우선, 없으면 제목·URL 사전, 없으면 null", () => {
    expect(classify(W49_CANDIDATES.qwen).company).toBe("Hugging Face");
    expect(classify(cand({ company: null, title: "Claude gets memory" })).company).toBe("Anthropic");
    expect(classify(cand({ kind: "code", url: "https://github.com/openai/codex", title: "openai/codex" })).company).toBe("OpenAI");
    expect(classify(W49_CANDIDATES.hnOpinion).company).toBeNull();
  });
  it("한국 관련: 한국어 원문 또는 키워드", () => {
    expect(classify(cand({ language: "ko", title: "새 모델" })).koreaRelated).toBe(true);
    expect(classify(cand({ title: "Now available in Korea" })).koreaRelated).toBe(true);
    expect(classify(cand({ title: "Now available in Brazil" })).koreaRelated).toBe(false);
  });
  it("입력 후보를 바꾸지 않는다", () => {
    const c = Object.freeze(cand({ metrics: Object.freeze({}) }));
    expect(() => classify(c)).not.toThrow();
  });
});
