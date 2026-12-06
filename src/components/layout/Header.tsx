import Link from "next/link";
import { Suspense } from "react";
import { Search } from "lucide-react";
import { getNav } from "@/lib/site";
import { Container } from "./Container";
import { Logo } from "./Logo";
import { MobileMenu } from "./MobileMenu";
import { NavLinks, NavLinksView } from "./NavLinks";
import { SearchShortcut } from "./SearchShortcut";
import { AuthStatus } from "./AuthStatus";

export function Header() {
  const nav = getNav();
  return (
    <header className="sticky top-0 z-30 border-b border-border-default bg-bg-page">
      <Container className="relative flex h-14 items-center justify-between md:h-[68px]">
        <div className="flex shrink-0 items-center gap-8">
          <Logo />
          <nav aria-label="주 메뉴" className="hidden xl:block">
            <Suspense fallback={<NavLinksView items={nav} pathname={null} />}>
              <NavLinks items={nav} />
            </Suspense>
          </nav>
        </div>

        <div className="hidden items-center gap-3 xl:flex">
          <SearchShortcut />
          <Link
            href="/search"
            aria-keyshortcuts="Control+K Meta+K"
            className="flex min-h-11 w-[260px] items-center gap-2 rounded-control bg-bg-surface px-3 text-caption text-text-tertiary"
          >
            <Search size={18} strokeWidth={1.75} aria-hidden="true" />
            <span className="flex-1">가이드, 프롬프트 검색</span>
            <kbd aria-hidden="true" className="rounded-control border border-border-default bg-bg-card px-1.5 font-sans text-label text-text-secondary">
              Ctrl K
            </kbd>
          </Link>
          <AuthStatus />
        </div>

        <div className="flex items-center xl:hidden">
          <Link
            href="/search"
            aria-label="검색"
            className="inline-flex size-11 items-center justify-center rounded-control text-text-primary"
          >
            <Search size={22} strokeWidth={1.75} aria-hidden="true" />
          </Link>
          <MobileMenu items={nav} />
        </div>
      </Container>
    </header>
  );
}
