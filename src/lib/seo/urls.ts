import "server-only";
import { getConnectorCatalog, getMcpCatalog, getSkillCatalog } from "@/lib/catalog";
import type { CatalogCardData } from "@/lib/catalog/view";
import { getGuides, getLessons, getPrompts, getVisibleCourses } from "@/lib/content";
import { getDiagnosticLastVerified } from "@/lib/content/diagnostic.server";
import { getGlossaryVerifiedAt } from "@/lib/content/glossary";
import { guideGroupPath, guidePath } from "@/lib/content/guide-groups";
import { NEWS_BASE_PATH, getAllWeeks, newsItemPath, newsWeekPath } from "@/lib/news";

export interface CanonicalUrl {
  path: string;
  /** YYYY-MM-DD, 콘텐츠의 lastVerified (현재 시각을 쓰지 않는다) */
  lastModified: string;
  priority: number;
  changeFrequency: "weekly" | "monthly" | "yearly";
}

const LEGAL_DATE = "2026-10-01";
/** /about 문구를 마지막으로 고친 날(YYYY-MM-DD). 소개 문구를 바꾸면 함께 바꾼다. */
const ABOUT_DATE = "2026-12-10";

function latest(dates: readonly string[], fallback: string): string {
  return dates.reduce((a, b) => (a > b ? a : b), fallback);
}

function itemUrls(base: string, items: readonly CatalogCardData[], fallback: string): CanonicalUrl[] {
  return items.map((i): CanonicalUrl => ({
    path: `${base}/${i.slug}`,
    lastModified: i.details?.updated ?? fallback,
    priority: 0.6,
    changeFrequency: "monthly",
  }));
}

/** 사이트맵과 llms.txt가 같이 쓰는 색인 대상 URL 목록. /all, ?tab, /search는 넣지 않는다. */
export function getCanonicalUrls(): CanonicalUrl[] {
  const courses = getVisibleCourses().filter((c) => c.status === "open");
  const lessons = getLessons();
  const guides = getGuides();
  const prompts = getPrompts();
  const mcp = getMcpCatalog();
  const skills = getSkillCatalog();
  const newsWeeks = getAllWeeks();
  const newsDates = newsWeeks.map((w) => w.publishedAt);

  const lessonDates = lessons.map((l) => l.lastVerified);
  const guideDates = guides.map((g) => g.lastVerified);
  const promptDates = prompts.map((p) => p.lastVerified);
  const all = [...lessonDates, ...guideDates, ...promptDates];

  return [
    { path: "/", lastModified: latest(all, LEGAL_DATE), priority: 1, changeFrequency: "weekly" },
    { path: "/courses", lastModified: latest(lessonDates, LEGAL_DATE), priority: 0.9, changeFrequency: "weekly" },
    { path: "/courses/diagnostic", lastModified: getDiagnosticLastVerified(), priority: 0.7, changeFrequency: "monthly" },
    ...courses.map((c): CanonicalUrl => ({
      path: `/courses/${c.slug}`,
      lastModified: latest(
        lessons.filter((l) => l.course === c.slug).map((l) => l.lastVerified),
        LEGAL_DATE,
      ),
      priority: 0.9,
      changeFrequency: "weekly",
    })),
    ...lessons
      .filter((l) => courses.some((c) => c.slug === l.course))
      .map((l): CanonicalUrl => ({
        path: `/courses/${l.course}/${l.slug}`,
        lastModified: l.lastVerified,
        priority: 0.8,
        changeFrequency: "monthly",
      })),
    { path: "/guides", lastModified: latest(guideDates, LEGAL_DATE), priority: 0.8, changeFrequency: "weekly" },
    ...[...new Set(guides.map((g) => g.group))].map((group): CanonicalUrl => ({
      path: guideGroupPath(group),
      lastModified: latest(guides.filter((g) => g.group === group).map((g) => g.lastVerified), LEGAL_DATE),
      priority: 0.7,
      changeFrequency: "weekly",
    })),
    ...guides.map((g): CanonicalUrl => ({
      path: guidePath(g),
      lastModified: g.lastVerified,
      priority: 0.7,
      changeFrequency: "monthly",
    })),
    { path: "/prompts", lastModified: latest(promptDates, LEGAL_DATE), priority: 0.8, changeFrequency: "weekly" },
    ...prompts.map((p): CanonicalUrl => ({
      path: `/prompts/${p.slug}`,
      lastModified: p.lastVerified,
      priority: 0.7,
      changeFrequency: "monthly",
    })),
    { path: "/connectors", lastModified: getConnectorCatalog().lastVerified, priority: 0.7, changeFrequency: "weekly" },
    { path: "/mcp", lastModified: mcp.lastVerified, priority: 0.7, changeFrequency: "weekly" },
    ...itemUrls("/mcp", mcp.items, mcp.lastVerified),
    { path: "/skills", lastModified: skills.lastVerified, priority: 0.7, changeFrequency: "weekly" },
    ...itemUrls("/skills", skills.items, skills.lastVerified),
    { path: NEWS_BASE_PATH, lastModified: latest(newsDates, LEGAL_DATE), priority: 0.8, changeFrequency: "weekly" },
    ...newsWeeks.map((w): CanonicalUrl => ({
      path: newsWeekPath(w.slug),
      lastModified: w.publishedAt,
      priority: 0.7,
      changeFrequency: "monthly",
    })),
    ...newsWeeks.flatMap((w) =>
      w.items.map((i): CanonicalUrl => ({
        path: newsItemPath(w.slug, i.id),
        lastModified: w.publishedAt,
        priority: 0.6,
        changeFrequency: "monthly",
      })),
    ),
    { path: "/glossary", lastModified: getGlossaryVerifiedAt(), priority: 0.6, changeFrequency: "monthly" },
    { path: "/about", lastModified: ABOUT_DATE, priority: 0.5, changeFrequency: "monthly" },
    { path: "/privacy", lastModified: LEGAL_DATE, priority: 0.2, changeFrequency: "yearly" },
    { path: "/terms", lastModified: LEGAL_DATE, priority: 0.2, changeFrequency: "yearly" },
    { path: "/contact", lastModified: LEGAL_DATE, priority: 0.2, changeFrequency: "yearly" },
  ];
}
