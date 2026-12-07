import { cn } from "@/components/ui/cn";
import { isEnabled } from "@/lib/flags";
import { Container } from "./Container";
import { IntentPrefetchLink } from "./IntentPrefetchLink";
import { Logo } from "./Logo";
import { shouldDeferPrefetch } from "./prefetch";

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
  /** true면 눈에 보이기만 해서는 미리 받지 않는다(큰 데이터를 끌고 오는 화면으로 가는 링크) */
  deferPrefetch?: boolean;
}

/** 4안 푸터(31:106): 배우기 / 쓰기 / 정책. 실제로 있는 경로만 건다. */
const COLUMNS: readonly FooterColumn[] = [
  {
    title: "배우기",
    links: [
      { href: "/courses", label: "학습 코스" },
      { href: "/guides", label: "AI 도구 가이드" },
      { href: "/connectors", label: "커넥터" },
      { href: "/mcp", label: "MCP" },
      { href: "/skills", label: "스킬" },
      { href: "/news", label: "최신 소식" },
    ],
  },
  {
    title: "쓰기",
    links: [
      { href: "/prompts", label: "프롬프트 템플릿" },
      { href: "/search", label: "검색", deferPrefetch: true },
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
    title: "정책",
    links: [
      { href: "/contact", label: "문의하기" },
      { href: "/terms", label: "이용약관" },
      { href: "/privacy", label: "개인정보처리방침", emphasis: true },
    ],
  },
];

function FooterNavColumn({ column }: { column: FooterColumn }) {
  return (
    <div className="md:w-[150px]">
      <h2 className="text-caption font-bold leading-none text-text-primary">{column.title}</h2>
      <ul className="mt-2 md:mt-3">
        {column.links.map((link) => (
          <li key={link.href}>
            <IntentPrefetchLink
              href={link.href}
              deferPrefetch={link.deferPrefetch === true || shouldDeferPrefetch(link.href)}
              className={cn(
                "flex min-h-11 items-center text-caption leading-none transition-colors hover:text-accent md:min-h-0 md:py-[5px]",
                link.emphasis ? "font-bold text-text-primary" : "text-text-secondary",
              )}
            >
              {link.label}
            </IntentPrefetchLink>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Footer() {
  const columns = COLUMNS.filter((col) => !col.community || isEnabled("COMMUNITY"));
  return (
    <footer className="bg-bg-surface">
      <Container className="py-8 md:py-11">
        <div className="flex flex-col gap-8 md:flex-row md:gap-[60px]">
          <div className="min-w-0 flex-1">
            <Logo showMark={false} compact />
            <p className="mt-3 text-label leading-[1.7] text-text-secondary">
              처음 쓰는 사람을 위한 무료 프롬프트 학습 서비스.
              {isEnabled("ADS") ? (
                <>
                  <br />
                  광고로 운영해요.
                </>
              ) : null}
            </p>
            <p className="mt-3 text-[11px] leading-[1.6] text-text-secondary">
              © 2026 PromptFit. All rights reserved.
              <br />
              도구 이름과 로고는 각 회사의 상표이며, 프롬핏은 공식 파트너가 아닙니다.
            </p>
          </div>
          <nav aria-label="푸터 메뉴" className="grid grid-cols-2 gap-x-6 gap-y-6 sm:grid-cols-3 md:flex md:gap-[60px]">
            {columns.map((col) => (
              <FooterNavColumn key={col.title} column={col} />
            ))}
          </nav>
        </div>
      </Container>
    </footer>
  );
}
