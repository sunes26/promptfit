import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/seo/jsonld";

// /search는 noindex 메타로 색인을 막는다. robots.txt로 막으면 크롤러가 noindex를 읽지 못한다.
const DISALLOW = ["/api/", "/dev/"];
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
