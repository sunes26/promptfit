"use client";

import Image from "next/image";
import { ToolMark } from "@/components/ui/ToolLogo";
import Link from "next/link";
import { ArrowUpRight, ChevronRight } from "lucide-react";
import { buttonClasses } from "@/components/ui/Button";
import { Drawer } from "@/components/ui/Drawer";
import { formatUpdated, type CatalogCardData } from "@/lib/catalog/view";
import { CATALOG_TAG } from "./CatalogCard";
import { BeforeBox, CanList, FirstTry, SimilarList, StepList, SummaryBox } from "./CatalogDetailSections";
import { CatalogInstall } from "./CatalogInstall";
import { ConnectorSteps } from "./ConnectorSupport";
import { OriginBadge } from "./OriginBadge";

export interface CatalogDrawerProps {
  /** 닫히는 동안에도 내용이 남도록 마지막으로 연 항목을 넘긴다 */
  item: CatalogCardData | null;
  open: boolean;
  onClose: () => void;
  /** 머리줄 글씨 앞부분. 예: 스킬, MCP */
  kindLabel: string;
  /** 태그 목록 제목. 예: 쓸 수 있는 곳 */
  tagsLabel?: string;
  /** 비슷한 항목을 누르면 그 항목으로 바꾼다 */
  onSelect?: (slug: string) => void;
  /** 출처 줄 대신 보여 줄 한 줄(커넥터: 공식 안내 확인 날짜) */
  detailNote?: string;
}

/** 맨 아래 큰 버튼: 4안 키트 Primary(모서리 12, 큰 크기) */
const BUTTON = buttonClasses("primary", "lg", false, "mt-8 w-full");

/** 카드를 누르면 오른쪽에서 열리는 상세 서랍(뒤 화면은 어둡게 하지 않음): 설명, 예시, 연결·설치 방법, 비슷한 항목, 링크. */
export function CatalogDrawer({
  item,
  open,
  onClose,
  kindLabel,
  tagsLabel = "쓸 수 있는 곳",
  onSelect,
  detailNote,
}: CatalogDrawerProps) {
  if (!item) return null;
  const details = item.details;
  const meta = [
    item.sourceLabel,
    item.license ? `${item.license} 라이선스` : null,
    details ? `${formatUpdated(details.updated)} 업데이트` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <Drawer
      open={open}
      onClose={onClose}
      dim={false}
      keepOpenSelector="[data-catalog-card]"
      title={item.name}
      headerLabel={`${kindLabel} · ${item.category}`}
      titleIcon={
        item.icon ? (
          <Image
            src={item.icon}
            alt=""
            width={32}
            height={32}
            unoptimized
            className="size-8 shrink-0 object-contain"
          />
        ) : undefined
      }
    >
      <p className="text-body-sm text-text-secondary">{item.subtitle}</p>
      {item.support ? (
        detailNote ? (
          <p className="mt-3 text-caption text-text-secondary">{detailNote}</p>
        ) : null
      ) : (
        <p className="mt-3 flex flex-wrap items-center gap-2 text-caption text-text-secondary">
          <OriginBadge origin={item.origin} />
          <span className="break-all">{meta}</span>
        </p>
      )}
      {details ? <TagRow item={item} tagsLabel={tagsLabel} /> : null}
      <p className="mt-5 text-body text-text-primary">{item.description}</p>
      <SummaryBox forWho={details?.forWho ?? null} example={item.example} />
      {details ? (
        <>
          <CanList items={details.can} />
          <StepList steps={details.steps} result={details.result} />
          <BeforeBox items={details.before} />
        </>
      ) : null}

      {item.support ? (
        <>
          <h3 className="mt-8 text-h4 font-bold text-text-primary">AI별로 연결하기</h3>
          <ConnectorSteps name={item.name} support={item.support} />
          <section className="mt-5 rounded-card bg-accent-weak px-5 py-4">
            <h3 className="text-body font-bold text-text-primary">쓰기 전에 알아 둘 것</h3>
            <ul className="mt-2 flex list-disc flex-col gap-1.5 pl-5 text-body-sm text-text-primary">
              <li>
                연결하면 AI가 그 서비스의 내 자료를 찾아 읽을 수 있어요. 필요 없는 권한은 승인하지 마세요.
              </li>
              <li>안 쓰면 각 AI의 커넥터(ChatGPT는 플러그인) 화면에서 연결을 끊어요.</li>
            </ul>
          </section>
        </>
      ) : (
        <>
          <h3 className="mt-8 text-h4 font-bold text-text-primary">
            {item.external ? "설치하기" : "연결하기"}
          </h3>
          <CatalogInstall item={item} />
        </>
      )}

      {details ? <FirstTry details={details} /> : null}

      {!details && item.tags.length > 0 ? (
        <>
          <p className="mt-8 text-label text-text-secondary">{tagsLabel}</p>
          <ul className="mt-2 flex flex-wrap gap-1.5">
            {item.tags.map((tag) => (
              <li key={tag.label} className={CATALOG_TAG}>
                <ToolMark tool={tag.logo} dotClass={tag.dot} />
                {tag.label}
              </li>
            ))}
          </ul>
        </>
      ) : null}

      {onSelect ? (
        <SimilarList
          kindLabel={kindLabel}
          category={item.category}
          items={item.similar}
          onSelect={onSelect}
        />
      ) : null}

      {item.external ? (
        <a href={item.href} target="_blank" rel="noopener noreferrer" className={BUTTON}>
          GitHub에서 보기
          <ArrowUpRight aria-hidden="true" strokeWidth={2} className="size-5" />
          <span className="sr-only"> (새 창)</span>
        </a>
      ) : (
        <Link href={item.href} className={BUTTON}>
          {item.support ? "커넥터 연결 가이드 보기" : "연결 방법 자세히 보기"}
          <ChevronRight aria-hidden="true" strokeWidth={2} className="size-5" />
        </Link>
      )}
    </Drawer>
  );
}

/** 머리 아래 한 줄: 쓸 수 있는 곳 */
function TagRow({ item, tagsLabel }: { item: CatalogCardData; tagsLabel: string }) {
  return (
    <ul className="mt-4 flex flex-wrap items-center gap-1.5" aria-label={tagsLabel}>
      {item.tags.map((tag) => (
        <li key={tag.label} className={CATALOG_TAG}>
          <ToolMark tool={tag.logo} dotClass={tag.dot} />
          {tag.label}
        </li>
      ))}
    </ul>
  );
}
