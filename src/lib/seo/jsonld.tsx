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

/**
 * 운영 주체(Organization)의 고정 식별자. 홈의 Organization·WebSite·Article·Course·카탈로그가
 * 모두 이 @id로 같은 엔티티를 가리킨다.
 * sameAs(공식 채널)는 저장소 안에서 운영 채널 주소를 확인할 수 없어 넣지 않았다. 확인되면 organizationJsonLd에만 추가한다.
 */
export const ORGANIZATION_ID = `${SITE.url.replace(/\/$/, "")}/#organization`;

const publisher = {
  "@type": "Organization",
  "@id": ORGANIZATION_ID,
  name: SITE.name,
  alternateName: SITE.nameEn,
  url: SITE.url,
} as const;

/** 글(Article)의 발행자. 구글 글 결과가 요구하는 로고를 함께 담는다. */
const articlePublisher = {
  ...publisher,
  logo: { "@type": "ImageObject", url: absoluteUrl("/icon.svg") },
} as const;

/** 다른 JSON-LD가 운영 주체를 가리킬 때 쓰는 최소 참조(@id + 이름·주소). */
export function organizationRef(): typeof publisher {
  return publisher;
}

/** 홈에 한 번 싣는 Organization 전체 정의. */
export function organizationJsonLd(): object {
  return {
    "@context": "https://schema.org",
    ...articlePublisher,
  };
}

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

/** 소개 페이지(/about)의 AboutPage. 운영 주체는 홈 Organization과 같은 @id로 가리키기만 한다(중복 정의 없음). */
export function aboutPageJsonLd(a: { title: string; description: string; path: string }): object {
  return {
    "@context": "https://schema.org",
    "@type": "AboutPage",
    name: a.title,
    description: a.description,
    url: absoluteUrl(a.path),
    inLanguage: "ko-KR",
    isPartOf: { "@type": "WebSite", name: SITE.name, url: SITE.url },
    about: { "@id": ORGANIZATION_ID },
    mainEntity: { "@id": ORGANIZATION_ID },
  };
}

export interface FaqEntry {
  readonly question: string;
  readonly answer: string;
}

/** 화면에 그대로 보이는 질문·답만 넣는다(보이지 않는 FAQ를 만들지 않는다). */
export function faqPageJsonLd(items: readonly FaqEntry[]): object {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    inLanguage: "ko-KR",
    mainEntity: items.map((it) => ({
      "@type": "Question",
      name: it.question,
      acceptedAnswer: { "@type": "Answer", text: it.answer },
    })),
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

/** ISO 8601 시간 길이. 45 → PT45M, 60 → PT1H, 250 → PT4H10M. 분은 정수로 반올림한다. */
export function isoDuration(minutes: number): string {
  const total = Math.max(Math.round(minutes), 0);
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `PT${h > 0 ? `${h}H` : ""}${m > 0 || h === 0 ? `${m}M` : ""}`;
}

/** 강의 한 편의 학습 자료 정보. 표시 시간(minutes)과 카드·선택 여부가 그대로 들어간다. */
export interface LessonLearning {
  minutes: number;
  isCard: boolean;
  track: "core" | "optional";
}

/** 규격 v2 강의만 학습 자료 정보를 만든다. 예전(classic) 강의는 undefined라 Article 그대로 나간다. */
export function lessonLearningInput(l: {
  layout: string;
  minutes: number;
  isCard: boolean;
  track: "core" | "optional";
}): LessonLearning | undefined {
  return l.layout === "v2" ? { minutes: l.minutes, isCard: l.isCard, track: l.track } : undefined;
}

function resourceType(l: Pick<LessonLearning, "isCard" | "track">): string {
  if (l.isCard) return "카드";
  return l.track === "optional" ? "선택 모듈" : "강의";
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
  /** 있으면 Article이면서 LearningResource로 표시하고 걸리는 시간을 담는다(v2 강의). */
  learning?: LessonLearning;
  /** 이 글이 바탕으로 삼은 원문(뉴스 출처). 있으면 isBasedOn으로 담는다. */
  basedOn?: { url: string; publisher?: string };
}

export function articleJsonLd(a: ArticleInput): object {
  return {
    "@context": "https://schema.org",
    "@type": a.learning ? ["Article", "LearningResource"] : "Article",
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
    ...(a.learning
      ? {
          timeRequired: isoDuration(a.learning.minutes),
          learningResourceType: resourceType(a.learning),
        }
      : {}),
    ...(a.basedOn
      ? {
          isBasedOn: {
            "@type": "CreativeWork",
            url: a.basedOn.url,
            ...(a.basedOn.publisher ? { publisher: { "@type": "Organization", name: a.basedOn.publisher } } : {}),
          },
        }
      : {}),
  };
}

/** 코스에 속한 강의 한 편(코스 JSON-LD의 hasPart 항목) */
export interface CoursePartInput extends LessonLearning {
  name: string;
  path: string;
}

export interface CourseInput {
  title: string;
  description: string;
  path: string;
  level: string;
  /** 수료 기준(코어) 강의의 표시 시간 합계(분). 선택 모듈은 넣지 않는다. */
  coreMinutes: number;
  /** 강의 목록. 선택 모듈은 track: "optional"로 구분해 함께 넘긴다. */
  parts?: readonly CoursePartInput[];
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
      ...(c.coreMinutes > 0 ? { courseWorkload: isoDuration(c.coreMinutes) } : {}),
    },
    ...(c.parts && c.parts.length > 0
      ? {
          hasPart: c.parts.map((p) => ({
            "@type": "LearningResource",
            name: p.name,
            url: absoluteUrl(p.path),
            inLanguage: "ko-KR",
            timeRequired: isoDuration(p.minutes),
            learningResourceType: resourceType(p),
            isAccessibleForFree: true,
          })),
        }
      : {}),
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
