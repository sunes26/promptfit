import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/seo/jsonld";

/*
 * 크롤러 정책(현재): 전부 허용. /api/, /dev/, /admin/ 만 막는다. 학습 수집 차단은 하지 않는다.
 * - 명시 허용: AI_CRAWLERS 6종. 봇별 그룹은 "*" 그룹을 대체하므로 disallow를 반복해 적는다.
 * - 개별 규칙 없음("*" 규칙, 즉 허용을 따름): ChatGPT-User, anthropic-ai, CCBot, Applebot-Extended,
 *   Bytespider, cohere-ai, Meta-ExternalAgent, Yeti(네이버), Daumoa(다음), Bingbot.
 * 정책을 바꾸는 것은 운영자 결정이다(audit GEO-05). 바꾸면 tests/unit/robots.test.ts의 현상 고정 테스트도 함께 고친다.
 */
// /search는 noindex 메타로 색인을 막는다. robots.txt로 막으면 크롤러가 noindex를 읽지 못한다.
const DISALLOW = ["/api/", "/dev/", "/admin/"];
const AI_CRAWLERS = [
  "GPTBot",
  "OAI-SearchBot",
  "ClaudeBot",
  "Claude-User",
  "PerplexityBot",
  "Google-Extended",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: DISALLOW },
      // 답변 엔진(GEO)이 콘텐츠를 읽고 인용할 수 있게 명시적으로 허용한다.
      ...AI_CRAWLERS.map((userAgent) => ({ userAgent, allow: "/", disallow: DISALLOW })),
    ],
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
