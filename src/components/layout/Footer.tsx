import Link from "next/link";
import { cn } from "@/components/ui/cn";
import { isEnabled } from "@/lib/flags";
import { Container } from "./Container";
import { Logo } from "./Logo";

interface FooterColumn {
  title: string;
  links: readonly FooterLink[];
  /** 기능 스위치가 꺼져 있으면 열 전체를 숨긴다 */
  community?: boolean;
}

interface FooterLink {
  href: string;
  label: string;
  emphasis?: boolean;
}

const COLUMNS: readonly FooterColumn[] = [
  {
    title: "학습",
    links: [
      { href: "/courses", label: "학습 코스" },
      { href: "/guides", label: "AI 도구 가이드" },
      { href: "/prompts", label: "프롬프트 템플릿" },
      { href: "/connectors", label: "커넥터" },
      { href: "/mcp", label: "MCP" },
      { href: "/skills", label: "스킬" },
    ],
  },
  {
    title: "커뮤니티",
    community: true,
    links: [
      { href: "/community", label: "자유게시판" },
      { href: "/community/prompts", label: "프롬프트 공유" },
      { href: "/community/popular", label: "인기글" },
    ],
  },
  {
    title: "정보",
    links: [
      { href: "/about", label: "프롬핏 소개" },
      { href: "/contact", label: "문의하기" },
      { href: "/terms", label: "이용약관" },
      { href: "/privacy", label: "개인정보처리방침", emphasis: true },
      { href: "/policy", label: "운영정책" },
    ],
  },
];

export function Footer() {
  const columns = COLUMNS.filter((col) => !col.community || isEnabled("COMMUNITY"));
  return (
    <footer className="border-t border-border-default bg-bg-surface">
      <Container className="py-12">
        <div className="flex flex-col gap-10 md:flex-row md:justify-between">
          <div>
            <Logo />
            <p className="mt-3 text-body-sm text-text-secondary">
              AI를 처음 쓰는 사람부터 개발자까지,
              <br />
              최신 AI 사용법을 무료로 배우는 곳
            </p>
          </div>
          <nav aria-label="푸터 메뉴" className="grid grid-cols-2 gap-x-10 gap-y-8 sm:grid-cols-3">
            {columns.map((col) => (
              <div key={col.title}>
                <h2 className="text-label text-text-tertiary">{col.title}</h2>
                <ul className="mt-2">
                  {col.links.map((link) => (
                    <li key={link.href}>
                      <Link
                        href={link.href}
                        className={cn(
                          "flex min-h-11 items-center text-body-sm hover:text-accent",
                          link.emphasis ? "font-semibold text-text-primary" : "text-text-secondary",
                        )}
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>
        <div className="mt-10 flex flex-col gap-2 border-t border-border-default pt-6 text-caption text-text-tertiary md:flex-row md:justify-between">
          <p>© 2026 프롬핏. 모든 콘텐츠는 무료로 공개됩니다.</p>
          <p>도구 이름과 로고는 각 회사의 상표이며, 프롬핏은 공식 파트너가 아닙니다.</p>
        </div>
      </Container>
    </footer>
  );
}
