import Link from "next/link";
import { Suspense } from "react";
import { Bookmark, Search } from "lucide-react";
import { getNav } from "@/lib/site";
import { Button } from "@/components/ui/Button";
import { Container } from "./Container";
import { IntentPrefetchLink } from "./IntentPrefetchLink";
import { Logo } from "./Logo";
import { MobileMenu } from "./MobileMenu";
import { NavLinks, NavLinksView } from "./NavLinks";
import { SearchShortcut } from "./SearchShortcut";
import { UserMenu } from "./UserMenu";

interface HeaderProps {
  variant?: "guest" | "member";
  nickname?: string;
}

/** 첫 행동 버튼이 가는 곳. 로그인 기능이 생기기 전까지는 코스 목록으로 보낸다. */
const START_HREF = "/courses";

const ICON_BUTTON =
  "inline-flex size-11 items-center justify-center rounded-full text-text-primary transition-colors hover:bg-bg-surface";

/** 4안 머리줄(데스크톱 31:4 높이 76 / 모바일 35:5 높이 64). */
export function Header({ variant = "guest", nickname = "프롬프터님" }: HeaderProps) {
  const nav = getNav();
  return (
    <header className="sticky top-0 z-30 border-b border-border-default bg-bg-page/95 backdrop-blur supports-[backdrop-filter]:bg-bg-page/85">
      <Container className="relative flex h-16 items-center gap-6 md:h-[76px]">
        <Logo className="shrink-0" />

        <nav aria-label="주 메뉴" className="hidden flex-1 justify-center xl:flex">
          <Suspense fallback={<NavLinksView items={nav} pathname={null} />}>
            <NavLinks items={nav} />
          </Suspense>
        </nav>

        <div className="hidden shrink-0 items-center gap-3 xl:flex">
          <SearchShortcut />
          <IntentPrefetchLink
            href="/search"
            aria-keyshortcuts="Control+K Meta+K"
            className="flex min-h-11 items-center gap-2 rounded-full bg-bg-search px-4 text-caption text-text-secondary transition-colors hover:text-text-primary"
          >
            <span>강의·가이드·템플릿·스킬·MCP 검색</span>
            <Search size={15} strokeWidth={2.25} aria-hidden="true" className="text-text-secondary" />
          </IntentPrefetchLink>
          {variant === "member" ? (
            <>
              <Link href="/me/bookmarks" aria-label="북마크" className={ICON_BUTTON}>
                <Bookmark size={20} strokeWidth={1.75} aria-hidden="true" />
              </Link>
              <UserMenu nickname={nickname} />
            </>
          ) : (
            <Button href={START_HREF} variant="dark">
              무료로 시작
            </Button>
          )}
        </div>

        <div className="ml-auto flex items-center gap-1 xl:hidden">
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
      </Container>
    </header>
  );
}
