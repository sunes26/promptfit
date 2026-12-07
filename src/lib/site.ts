import { isEnabled } from "@/lib/flags";

export interface SiteUrlEnv {
  readonly NEXT_PUBLIC_SITE_URL?: string;
  readonly VERCEL_ENV?: string;
  readonly VERCEL_PROJECT_PRODUCTION_URL?: string;
  readonly VERCEL_URL?: string;
}

const LOCAL_SITE_URL = "http://localhost:3000";

function clean(value: string | undefined): string {
  return (value ?? "").trim().replace(/\/+$/, "");
}

/**
 * 사이트 주소를 정한다(끝 슬래시 없음, 던지지 않음).
 * 순서: NEXT_PUBLIC_SITE_URL → 운영 배포의 운영 도메인 → 배포 주소(VERCEL_URL) → 로컬.
 * Vercel 변수는 호스트만 담겨 있어 https://를 붙인다.
 */
export function resolveSiteUrl(env: SiteUrlEnv): string {
  const explicit = clean(env.NEXT_PUBLIC_SITE_URL);
  if (explicit) return explicit;
  const production = clean(env.VERCEL_PROJECT_PRODUCTION_URL);
  if (env.VERCEL_ENV === "production" && production) return `https://${production}`;
  const deployment = clean(env.VERCEL_URL);
  if (deployment) return `https://${deployment}`;
  return LOCAL_SITE_URL;
}

/** 사이트 전역 상수. 운영 도메인이 정해지면 NEXT_PUBLIC_SITE_URL만 바꾸면 된다. */
export const SITE = {
  name: "프롬핏",
  nameEn: "Promptfit",
  title: "프롬핏 - AI 사용 강의 사이트",
  description:
    "ChatGPT·Claude·Gemini 사용법을 처음부터 차근차근. 초급 코스, 도구별 가이드, 바로 쓰는 프롬프트 템플릿을 모두 무료로 배워요.",
  url: resolveSiteUrl({
    NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
    VERCEL_ENV: process.env.VERCEL_ENV,
    VERCEL_PROJECT_PRODUCTION_URL: process.env.VERCEL_PROJECT_PRODUCTION_URL,
    VERCEL_URL: process.env.VERCEL_URL,
  }),
  locale: "ko_KR",
  /** 문의 메일. 비어 있으면 문의 화면에 메일 주소 대신 준비 중 안내가 나온다. */
  contactEmail: process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "",
} as const;

/** 새로 생긴 메뉴에 붙이는 배지 문구 */
export const NEW_BADGE_LABEL = "NEW";

export const NAV = [
  { href: "/courses", label: "학습 코스" },
  { href: "/guides", label: "AI 도구 가이드" },
  { href: "/prompts", label: "프롬프트 템플릿" },
  { href: "/connectors", label: "커넥터" },
  { href: "/mcp", label: "MCP" },
  { href: "/skills", label: "스킬" },
  { href: "/news", label: "최신 소식", badge: NEW_BADGE_LABEL },
  { href: "/community", label: "커뮤니티" },
] as const;

export interface SiteNavItem {
  readonly href: string;
  readonly label: string;
  /** 라벨 옆에 붙는 작은 배지(예: NEW) */
  readonly badge?: string;
}

/** 기능 스위치를 반영한 주 메뉴. 커뮤니티는 COMMUNITY 스위치가 켜졌을 때만 보인다. */
export function getNav(): readonly SiteNavItem[] {
  return NAV.filter((item) => item.href !== "/community" || isEnabled("COMMUNITY"));
}
