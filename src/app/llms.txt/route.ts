import { getMcpItems, getSkillItems } from "@/lib/catalog";
import { getGuides, getLessons, getPrompts, getVisibleCourses } from "@/lib/content";
import { courseLlmsLines, llmsLine } from "@/lib/seo/llms-courses";
import { getAllWeeks, newsItemPath, newsWeekPath } from "@/lib/news";
import { SITE } from "@/lib/site";
import { guidePath } from "@/lib/content/guide-groups";

const line = llmsLine;

const LIST_PAGES: readonly (readonly [string, string, string])[] = [
  ["커넥터", "/connectors", "ChatGPT·Claude·Gemini에 연결할 수 있는 앱과 서비스 목록"],
  ["MCP 서버", "/mcp", "AI에 외부 도구를 붙여 주는 MCP 서버 모음"],
  ["스킬", "/skills", "Claude 스킬을 골라 설치하는 방법과 목록"],
  ["프롬프트 템플릿", "/prompts", "바로 복사해 쓰는 프롬프트 템플릿 목록"],
  ["AI 용어 풀이", "/glossary", "프롬프트·환각·토큰 같은 말을 쉬운 말로 먼저 풀어 쓴 용어 사전"],
];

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
  const newsLines = getAllWeeks().flatMap((w) => [
    line(`최신 소식 ${w.label}`, newsWeekPath(w.slug), w.description),
    ...w.items.map((i) => line(i.title, newsItemPath(w.slug, i.id), i.subtitle)),
  ]);
  const listLines = LIST_PAGES.map(([title, path, desc]) => line(title, path, desc));

  const body = [
    `# ${SITE.name} (${SITE.nameEn})`,
    "",
    `> ${SITE.description}`,
    "",
    "모든 글은 직접 실행해 확인한 날짜(마지막 확인)를 함께 적습니다. 한국어 문서입니다.",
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
    "## 스킬",
    ...catalogLines("/skills", getSkillItems()),
    "",
    "## MCP 서버",
    ...catalogLines("/mcp", getMcpItems()),
    "",
  ].join("\n");

  return new Response(body, {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=86400",
    },
  });
}
