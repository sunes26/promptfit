import { SITE } from "@/lib/site";

/** 절대 URL. canonical·구조화 데이터·사이트맵이 같은 규칙을 쓴다. */
export function absoluteUrl(path: string): string {
  const base = SITE.url.replace(/\/$/, "");
  return `${base}${path.startsWith("/") ? path : `/${path}`}`;
}

/** <script type="application/ld+json">에 넣을 문자열. `<`를 이스케이프해 주입을 막는다. */
export function jsonLdString(data: object): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

const publisher = {
  "@type": "Organization",
  name: SITE.name,
  alternateName: SITE.nameEn,
  url: SITE.url,
} as const;

export function websiteJsonLd(): object {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE.name,
    alternateName: SITE.nameEn,
    url: SITE.url,
    inLanguage: "ko-KR",
    description: SITE.description,
    publisher,
    potentialAction: {
      "@type": "SearchAction",
      target: { "@type": "EntryPoint", urlTemplate: `${absoluteUrl("/search")}?q={search_term_string}` },
      "query-input": "required name=search_term_string",
    },
  };
}

export interface BreadcrumbEntry {
  name: string;
  path: string;
}

export function breadcrumbJsonLd(items: BreadcrumbEntry[]): object {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: it.name,
      item: absoluteUrl(it.path),
    })),
  };
}

export interface ArticleInput {
  title: string;
  description: string;
  path: string;
  dateModified: string; // YYYY-MM-DD
  section?: string;
  keywords?: string[];
}

export function articleJsonLd(a: ArticleInput): object {
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: a.title,
    description: a.description,
    url: absoluteUrl(a.path),
    mainEntityOfPage: absoluteUrl(a.path),
    inLanguage: "ko-KR",
    dateModified: a.dateModified,
    datePublished: a.dateModified,
    articleSection: a.section,
    keywords: a.keywords?.join(", "),
    author: publisher,
    publisher,
    isAccessibleForFree: true,
  };
}

export interface CourseInput {
  title: string;
  description: string;
  path: string;
  level: string;
  lessonCount: number;
  outcomes: string[];
}

export function courseJsonLd(c: CourseInput): object {
  return {
    "@context": "https://schema.org",
    "@type": "Course",
    name: c.title,
    description: c.description,
    url: absoluteUrl(c.path),
    inLanguage: "ko-KR",
    educationalLevel: c.level,
    teaches: c.outcomes,
    numberOfCredits: c.lessonCount,
    isAccessibleForFree: true,
    provider: publisher,
    offers: { "@type": "Offer", price: 0, priceCurrency: "KRW", category: "Free" },
    hasCourseInstance: {
      "@type": "CourseInstance",
      courseMode: "online",
      courseWorkload: `PT${c.lessonCount * 10}M`,
    },
  };
}

/** 페이지에 JSON-LD를 넣는 서버 컴포넌트. */
export function JsonLd({ data }: { data: object | object[] }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: jsonLdString(data) }}
    />
  );
}
