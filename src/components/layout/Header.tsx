import { Suspense } from "react";
import { Search } from "lucide-react";
import { getNav } from "@/lib/site";
import { Container } from "./Container";
import { IntentPrefetchLink } from "./IntentPrefetchLink";
import { Logo } from "./Logo";
import { MobileMenu } from "./MobileMenu";
import { NavLinks, NavLinksView } from "./NavLinks";
import { SearchShortcut } from "./SearchShortcut";
import { AuthStatus } from "./AuthStatus";
import { AuthSessionProvider } from "./AuthSession";
import { VaultSync } from "@/components/vault/VaultSync";
import { ProgressSync } from "./ProgressSync";

/**
 * 4안 머리줄(데스크톱 31:4 높이 76 / 모바일 35:5 높이 64). 로그인 상태는 AuthStatus가 브라우저에서 확인한다.
 * 데스크톱 메뉴로 펼칠지는 화면 폭이 아니라 머리줄 폭(rem)으로 정한다. 글자 크기를 키우면(html 글자 크기·브라우저 글자 크기)
 * rem이 커져 78rem이 넘지 못하므로 메뉴·검색·로그인이 밖으로 밀리지 않고 모바일 머리줄(메뉴 버튼)로 접힌다.
 */
export function Header() {
  const nav = getNav();
  return (
    <header className="@container sticky top-0 z-30 border-b border-border-default bg-bg-page/95 backdrop-blur supports-[backdrop-filter]:bg-bg-page/85">
      <Container className="relative flex h-16 items-center gap-4 md:h-[76px] min-[1400px]:gap-6">
        <AuthSessionProvider>
        <ProgressSync />
        <VaultSync />
        <Logo className="shrink-0" />

        <nav aria-label="주 메뉴" className="hidden flex-1 justify-center @min-[78rem]:flex">
          <Suspense fallback={<NavLinksView items={nav} pathname={null} />}>
            <NavLinks items={nav} />
          </Suspense>
        </nav>

        <div className="hidden shrink-0 items-center gap-3 @min-[78rem]:flex">
          <SearchShortcut />
          <IntentPrefetchLink
            href="/search"
            aria-keyshortcuts="Control+K Meta+K"
            className="flex min-h-11 items-center gap-2 rounded-full bg-bg-search px-4 text-caption text-text-secondary transition-colors hover:text-text-primary"
          >
            <span>강의·가이드·템플릿·스킬·MCP 검색</span>
            <Search size={15} strokeWidth={2.25} aria-hidden="true" className="text-text-secondary" />
          </IntentPrefetchLink>
          <AuthStatus />
        </div>

        <div className="ml-auto flex items-center gap-1 @min-[78rem]:hidden">
          <IntentPrefetchLink
            href="/search"
            aria-label="검색"
            className="inline-flex size-11 items-center justify-center rounded-full"
          >
            <span className="grid size-9 place-items-center rounded-full bg-bg-search text-text-primary">
              <Search size={17} strokeWidth={2} aria-hidden="true" />
            </span>
          </IntentPrefetchLink>
          <MobileMenu items={nav} />
        </div>
        </AuthSessionProvider>
      </Container>
    </header>
  );
}
