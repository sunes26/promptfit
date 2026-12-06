import { isEnabled } from "@/lib/flags";

/** 사이트 전역 상수. 운영 도메인이 정해지면 NEXT_PUBLIC_SITE_URL만 바꾸면 된다. */
export const SITE = {
  name: "프롬핏",
  nameEn: "Promptfit",
  title: "프롬핏 - AI 사용 강의 사이트",
  description:
    "ChatGPT·Claude·Gemini 사용법을 처음부터 차근차근. 초급 코스, 도구별 가이드, 바로 쓰는 프롬프트 템플릿을 모두 무료로 배워요.",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  locale: "ko_KR",
  /** 문의 메일. 비어 있으면 문의 화면에 메일 주소 대신 준비 중 안내가 나온다. */
  contactEmail: process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "",
} as const;

export const NAV = [
  { href: "/courses", label: "학습 코스" },
  { href: "/guides", label: "AI 도구 가이드" },
  { href: "/prompts", label: "프롬프트 템플릿" },
  { href: "/connectors", label: "커넥터" },
  { href: "/mcp", label: "MCP" },
  { href: "/skills", label: "스킬" },
  { href: "/community", label: "커뮤니티" },
] as const;

export interface SiteNavItem {
  readonly href: string;
  readonly label: string;
}

/** 기능 스위치를 반영한 주 메뉴. 커뮤니티는 COMMUNITY 스위치가 켜졌을 때만 보인다. */
export function getNav(): readonly SiteNavItem[] {
  return NAV.filter((item) => item.href !== "/community" || isEnabled("COMMUNITY"));
}
