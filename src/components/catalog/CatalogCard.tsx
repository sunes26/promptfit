import type { MouseEvent } from "react";
import Image from "next/image";
import { ToolMark } from "@/components/ui/ToolLogo";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { CatalogCardData } from "@/lib/catalog/view";
import { CopyButton } from "@/components/content/CopyButton";
import { Badge } from "@/components/ui/Badge";
import { buttonClasses } from "@/components/ui/Button";
import { cn } from "@/components/ui/cn";
import { SupportCells } from "./ConnectorSupport";
import { OriginBadge } from "./OriginBadge";

export interface CatalogCardCopy {
  /** 예시 상자 위 작은 글씨. 예: 이렇게 시켜요 */
  exampleLabel: string;
  /** 오른쪽 아래 버튼. 예: 연결 방법 */
  actionLabel: string;
  /** 태그 목록의 읽기용 이름. 예: 쓸 수 있는 AI */
  tagsLabel: string;
}

/** 도구 태그: ui/Tag의 ToolTag와 같은 알약 모양(점 색은 데이터에서 받는다) */
export const CATALOG_TAG =
  "inline-flex items-center gap-1.5 rounded-full border border-border-default bg-bg-card px-2.5 py-1 text-label font-medium leading-none text-text-secondary";

/** ui/Card raised와 같은 겉모양(모서리 14·옅은 그림자·Line 테두리). article이어야 해서 Card를 직접 쓰지 않는다 */
const CARD = "relative flex h-full min-w-0 flex-col rounded-card border bg-bg-card p-[22px] shadow-card sm:p-6";

/** MCP·스킬·커넥터 카드: 이름·분류, 설명, 예시 문장, 출처·설치 문장·태그(커넥터는 AI별 지원 칸). */
export interface CatalogCardProps {
  item: CatalogCardData;
  copy: CatalogCardCopy;
  /** 있으면 카드 전체를 눌러 상세 서랍을 열고, 오른쪽 아래 안내 버튼은 숨긴다 */
  onOpen?: (slug: string) => void;
  /** 상세 서랍이 이 카드를 보여 주는 중이면 테두리를 강조한다 */
  selected?: boolean;
  /** 항목별 페이지 주소. 있으면 이름이 진짜 링크가 되고(검색 로봇·새 탭용), 그냥 누르면 서랍이 열린다 */
  pageHref?: string;
}

const TITLE_CLASS =
  "text-left after:absolute after:inset-0 after:rounded-card hover:text-accent-strong hover:underline";

/** 수정 키 없이 왼쪽 버튼으로 누른 것만 서랍을 연다. 새 탭·새 창 같은 동작은 브라우저에 맡긴다 */
function isPlainLeftClick(e: MouseEvent<HTMLElement>): boolean {
  return e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;
}

export function CatalogCard({ item, copy, onOpen, selected = false, pageHref }: CatalogCardProps) {
  const action = (
    <>
      {copy.actionLabel}
      <ChevronRight aria-hidden="true" strokeWidth={2} className="size-4" />
      <span className="sr-only">: {item.name}</span>
      {item.external ? <span className="sr-only"> (GitHub, 새 창)</span> : null}
    </>
  );
  const actionClass = buttonClasses("secondary", "md", false, "shrink-0");

  return (
    <article
      data-catalog-card=""
      className={cn(CARD, selected ? "border-accent ring-1 ring-accent" : "border-border-default")}
    >
      <Badge variant="success" className="self-start">
        {item.category}
      </Badge>
      <header className={cn("mt-3 flex min-w-0 gap-2", item.icon ? "items-center" : "items-baseline")}>
        {item.icon ? (
          <Image src={item.icon} alt="" width={24} height={24} unoptimized className="size-6 shrink-0 object-contain" />
        ) : null}
        <h3 className="min-w-0 text-h4 font-bold text-text-primary">
          {onOpen && pageHref ? (
            <Link
              href={pageHref}
              aria-haspopup="dialog"
              data-catalog-slug={item.slug}
              onClick={(e) => {
                if (!isPlainLeftClick(e)) return;
                e.preventDefault();
                onOpen(item.slug);
              }}
              className={TITLE_CLASS}
            >
              {item.name}
            </Link>
          ) : onOpen ? (
            <button
              type="button"
              onClick={() => onOpen(item.slug)}
              aria-haspopup="dialog"
              data-catalog-slug={item.slug}
              className={TITLE_CLASS}
            >
              {item.name}
            </button>
          ) : (
            item.name
          )}
        </h3>
        <span className="truncate text-label text-text-secondary">{item.subtitle}</span>
      </header>
      <p className="mt-2 min-w-0 text-body-sm text-text-secondary">{item.description}</p>
      <div className="mt-4 min-w-0 rounded-control bg-bg-surface px-3.5 py-3">
        <p className="text-label text-text-secondary">{copy.exampleLabel}</p>
        <p className="mt-0.5 text-body-sm font-medium text-text-primary">&ldquo;{item.example}&rdquo;</p>
      </div>
      {item.support ? (
        <SupportCells support={item.support} />
      ) : (
        <>
          <p className="mt-3 flex min-w-0 items-center gap-2 text-label text-text-secondary">
            <OriginBadge origin={item.origin} />
            <span className="truncate">{item.sourceLabel}</span>
          </p>
          <InstallBox item={item} />
          <footer className="mt-auto flex items-end justify-between gap-2 pt-4">
            <ul className="flex min-w-0 flex-wrap gap-1.5" aria-label={copy.tagsLabel}>
              {item.tags.map((tag) => (
                <li key={tag.label} className={CATALOG_TAG}>
                  <ToolMark tool={tag.logo} dotClass={tag.dot} />
                  {tag.label}
                </li>
              ))}
            </ul>
            {onOpen ? null : item.external ? (
              <a href={item.href} target="_blank" rel="noopener noreferrer" className={actionClass}>
                {action}
              </a>
            ) : (
              <Link href={item.href} className={actionClass}>
                {action}
              </Link>
            )}
          </footer>
        </>
      )}
    </article>
  );
}

/** Claude Code에 붙여 넣으면 설치되는 부탁 문장과 복사 버튼. 공식 커넥터는 앱 설정 안내만 보여 준다. */
function InstallBox({ item }: { item: CatalogCardData }) {
  if (!item.installPrompt) {
    return (
      <p className="mt-3 text-label text-text-secondary">
        Claude Code가 아니라 AI 앱의 설정 → 커넥터에서 찾아 연결해요.
      </p>
    );
  }
  return (
    <div className="relative z-10 mt-3 rounded-control border border-border-default bg-bg-card px-3 py-2">
      <p className="text-label font-bold text-text-secondary">Claude Code에 붙여 넣으면 설치돼요</p>
      <div className="mt-1 flex items-center gap-2">
        <p className="min-w-0 flex-1 break-all text-label text-text-primary">{item.installPrompt}</p>
        <CopyButton
          text={item.installPrompt}
          tool="claude"
          ariaLabel={`${item.name} 설치 문장 복사`}
          size="sm"
          className="shrink-0"
        />
      </div>
    </div>
  );
}
