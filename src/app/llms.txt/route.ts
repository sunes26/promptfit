import { getMcpItems, getSkillItems } from "@/lib/catalog";
import { getGuides, getLessons, getPrompts, getVisibleCourses } from "@/lib/content";
import { courseLlmsLines, llmsLine } from "@/lib/seo/llms-courses";
import { getAllWeeks, newsItemPath, newsWeekPath } from "@/lib/news";
import { LEGAL_CONTACT_EMAIL } from "@/content-legal/types";
import { SITE } from "@/lib/site";
import { guidePath } from "@/lib/content/guide-groups";

const line = llmsLine;

const LIST_PAGES: readonly (readonly [string, string, string])[] = [
  ["커넥터", "/connectors", "ChatGPT·Claude·Gemini에 연결할 수 있는 앱과 서비스 목록"],
  ["MCP 서버", "/mcp", "AI에 외부 도구를 붙여 주는 MCP 서버 모음"],
  ["스킬", "/skills", "Claude 스킬을 골라 설치하는 방법과 목록"],
  ["프롬프트 템플릿", "/prompts", "바로 복사해 쓰는 프롬프트 템플릿 목록"],
  [
    "내 수준 알아보기",
    "/courses/diagnostic",
    "5문항으로 AI 초급 코스의 어느 강부터 시작하면 좋을지 알려 주는 진단(로그인 없음)",
  ],
  ["AI 용어 풀이", "/glossary", "프롬프트·환각·토큰 같은 말을 쉬운 말로 먼저 풀어 쓴 용어 사전"],
];

/** 운영·정책 안내 페이지. 신뢰 정보(문의 창구, 개인정보, 약관)를 한곳에 모은다. */
const SITE_INFO_PAGES: readonly (readonly [string, string, string])[] = [
  ["프롬핏 소개", "/about", "무엇을 배우는 곳인지, 코스 구성, 운영 주체와 문의처, 자주 묻는 질문"],
  ["문의하기", "/contact", "궁금한 점, 틀린 정보, 새 강의 요청, 제휴, 개인정보 요청을 보내는 방법"],
  ["개인정보처리방침", "/privacy", "모으는 개인정보, 쓰는 목적, 보관 기간, 이용자의 권리"],
  ["이용약관", "/terms", "서비스 내용, 회원의 의무, 콘텐츠 저작권, 면책"],
];

/** 본문에 풀어 쓰는 최신 소식 주차 수. 이보다 오래된 주차는 Optional로 내린다. */
const RECENT_NEWS_WEEKS = 4;

/** 항목 페이지(/skills/<slug>, /mcp/<slug>)를 가리키는 줄들 */
const catalogLines = (
  base: "/skills" | "/mcp",
  items: readonly { slug: string; name: string; description: string }[],
): string[] => items.map((i) => line(i.name, `${base}/${i.slug}`, i.description));

export function GET(): Response {
  const courses = getVisibleCourses().filter((c) => c.status === "open");
  const lessons = getLessons();

  const courseLines = courseLlmsLines(courses, lessons);
  const guideLines = getGuides().map((g) => line(g.title, guidePath(g), g.description));
  const promptLines = getPrompts().map((p) => line(p.title, `/prompts/${p.slug}`, p.description));
  const weekLines = (w: ReturnType<typeof getAllWeeks>[number]): string[] => [
    line(`최신 소식 ${w.label}`, newsWeekPath(w.slug), w.description),
    ...w.items.map((i) => line(i.title, newsItemPath(w.slug, i.id), i.subtitle)),
  ];
  const weeks = getAllWeeks();
  const newsLines = weeks.slice(0, RECENT_NEWS_WEEKS).flatMap(weekLines);
  const olderNewsLines = weeks.slice(RECENT_NEWS_WEEKS).flatMap(weekLines);
  const listLines = LIST_PAGES.map(([title, path, desc]) => line(title, path, desc));
  const siteInfoLines = SITE_INFO_PAGES.map(([title, path, desc]) => line(title, path, desc));

  const body = [
    `# ${SITE.name} (${SITE.nameEn})`,
    "",
    `> ${SITE.description}`,
    "",
    "모든 글은 직접 실행해 확인한 날짜(마지막 확인)를 함께 적습니다. 한국어 문서입니다.",
    `운영: 프롬핏 운영자(대표). 문의: ${LEGAL_CONTACT_EMAIL}. 모든 강의·가이드·템플릿은 무료입니다.`,
    "",
    "## 코스",
    ...courseLines,
    "",
    "## 가이드",
    ...guideLines,
    "",
    "## 템플릿",
    ...promptLines,
    "",
    "## 최신 소식",
    ...newsLines,
    "",
    "## 목록 페이지",
    ...listLines,
    "",
    "## 사이트 정보",
    ...siteInfoLines,
    "",
    // llmstxt.org의 Optional: 컨텍스트가 모자라면 건너뛰어도 되는 보조 자료(스킬·MCP 항목, 오래된 소식)
    "## Optional",
    ...catalogLines("/skills", getSkillItems()),
    ...catalogLines("/mcp", getMcpItems()),
    ...olderNewsLines,
    "",
  ].join("\n");

  return new Response(body, {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=86400",
    },
  });
}
