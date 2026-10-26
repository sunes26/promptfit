import { getCourses, getGuides, getLessons, getPrompts } from "@/lib/content";
import { absoluteUrl } from "@/lib/seo/jsonld";
import { SITE } from "@/lib/site";
import { guidePath } from "@/lib/content/guide-groups";

const line = (title: string, path: string, desc: string): string =>
  `- [${title}](${absoluteUrl(path)}): ${desc}`;

export function GET(): Response {
  const courses = getCourses().filter((c) => c.status === "open");
  const lessons = getLessons();

  const courseLines = courses.flatMap((c) => [
    line(c.title, `/courses/${c.slug}`, c.summary),
    ...lessons
      .filter((l) => l.course === c.slug)
      .map((l) => line(`${c.title} ${l.order}강 ${l.title}`, `/courses/${c.slug}/${l.slug}`, l.description)),
  ]);
  const guideLines = getGuides().map((g) => line(g.title, guidePath(g), g.description));
  const promptLines = getPrompts().map((p) => line(p.title, `/prompts/${p.slug}`, p.description));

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
  ].join("\n");

  return new Response(body, {
    headers: { "Content-Type": "text/markdown; charset=utf-8" },
  });
}
