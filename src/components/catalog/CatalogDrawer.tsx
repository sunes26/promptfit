"use client";

import Image from "next/image";
import { Drawer } from "@/components/ui/Drawer";
import { useMediaQuery } from "@/components/ui/useMediaQuery";
import type { CatalogCardData } from "@/lib/catalog/view";
import { CatalogDetailBody } from "./CatalogDetailBody";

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
  /** 항목 페이지 주소(스킬·MCP). 있으면 맨 아래 버튼 위에 "이 스킬 페이지로 보기" 링크를 둔다 */
  pageHref?: (slug: string) => string;
  /** 상세 JSON을 받아 오지 못했다 */
  detailsError?: boolean;
}

/** 서랍이 화면을 거의 다 덮는 폭(Drawer 패널 max-w 560px 미만). 이때는 뒤 화면을 쓸 수 없으니 모달로 연다. */
const PHONE_QUERY = "(max-width: 559px)";

/** 지금 보는 항목의 카드 제목(링크 또는 버튼). 목록에 없으면 null */
export function findCardTrigger(slug: string): HTMLElement | null {
  const safe = slug.replace(/[\\"]/g, "\\$&");
  return document.querySelector<HTMLElement>(`[data-catalog-card] [data-catalog-slug="${safe}"]`);
}

/** 카드를 누르면 오른쪽에서 열리는 상세 서랍(넓은 화면에서는 뒤 화면을 어둡게 하지 않고, 폰에서는 모달): 설명, 예시, 연결·설치 방법, 비슷한 항목, 링크. */
export function CatalogDrawer({
  item,
  open,
  onClose,
  kindLabel,
  tagsLabel,
  onSelect,
  detailNote,
  pageHref,
  detailsError,
}: CatalogDrawerProps) {
  const isPhone = useMediaQuery(PHONE_QUERY);
  if (!item) return null;
  return (
    <Drawer
      open={open}
      onClose={onClose}
      dim={isPhone}
      resetKey={item.slug}
      keepOpenSelector="[data-catalog-card]"
      restoreTarget={() => findCardTrigger(item.slug)}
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
      <CatalogDetailBody
        item={item}
        kindLabel={kindLabel}
        tagsLabel={tagsLabel}
        onSelect={onSelect}
        detailNote={detailNote}
        pageHref={pageHref}
        detailsError={detailsError}
      />
    </Drawer>
  );
}
