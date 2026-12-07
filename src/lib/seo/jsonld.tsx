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

/** 글(Article)의 발행자. 구글 글 결과가 요구하는 로고를 함께 담는다. */
const articlePublisher = {
  ...publisher,
  logo: { "@type": "ImageObject", url: absoluteUrl("/icon.svg") },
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
  /** 실제로 처음 올린 날(YYYY-MM-DD). 모르면 넣지 않는다: 확인한 날로 대신하지 않는다. */
  datePublished?: string;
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
    ...(a.datePublished ? { datePublished: a.datePublished } : {}),
    articleSection: a.section,
    keywords: a.keywords?.join(", "),
    image: absoluteUrl("/opengraph-image"),
    author: publisher,
    publisher: articlePublisher,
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
  /** 가장 늦게 확인한 강의 날짜(YYYY-MM-DD). 없으면 dateModified를 넣지 않는다. */
  dateModified?: string;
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
    ...(c.dateModified ? { dateModified: c.dateModified } : {}),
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

export interface ItemListEntry {
  name: string;
  path: string;
}

/** 목록 화면의 ItemList. 항목은 화면에 보이는 순서 그대로, 주소는 절대 주소로 넣는다. */
export function itemListJsonLd(items: readonly ItemListEntry[]): object {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    numberOfItems: items.length,
    itemListElement: items.map((it, i) => ({
      "@type": "ListItem",
      position: i + 1,
      url: absoluteUrl(it.path),
      name: it.name,
    })),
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
