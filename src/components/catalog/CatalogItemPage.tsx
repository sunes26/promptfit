import type { Metadata } from "next";
import { ChevronLeft } from "lucide-react";
import { Container } from "@/components/layout/Container";
import { IntentPrefetchLink } from "@/components/layout/IntentPrefetchLink";
import { Breadcrumb } from "@/components/ui/Breadcrumb";
import { getMcpCatalog, getSkillCatalog } from "@/lib/catalog";
import { formatDate, type CatalogCardData } from "@/lib/catalog/view";
import { softwareSourceCodeJsonLd } from "@/lib/catalog/jsonld";
import { composeItemDescription } from "@/lib/seo/describe";
import { JsonLd, breadcrumbJsonLd } from "@/lib/seo/jsonld";
import { pageOpenGraph } from "@/lib/seo/open-graph";
import { CatalogDetailBody } from "./CatalogDetailBody";

export interface CatalogItemKind {
  /** 목록 화면 제목이자 이동 경로 이름. 예: 스킬 */
  listTitle: string;
  /** 목록 주소. 예: /skills */
  listPath: string;
  /** 비슷한 항목·태그 제목에 쓰는 글자. 예: 스킬 */
  kindLabel: string;
  tagsLabel: string;
}

export const SKILL_KIND: CatalogItemKind = {
  listTitle: "스킬",
  listPath: "/skills",
  kindLabel: "스킬",
  tagsLabel: "쓸 수 있는 곳",
};

export const MCP_KIND: CatalogItemKind = {
  listTitle: "MCP",
  listPath: "/mcp",
  kindLabel: "MCP",
  tagsLabel: "쓸 수 있는 AI",
};

/**
 * 항목 페이지의 title. 스킬은 "이름 (영문 이름)", MCP는 "이름 MCP".
 * 영문 이름에 이미 괄호가 있으면 괄호가 겹치므로 영문 이름은 빼고 이름만 쓴다.
 */
export function catalogItemTitle(kind: CatalogItemKind, item: CatalogCardData): string {
  if (kind === MCP_KIND) return `${item.name} MCP`;
  return item.subtitle.includes("(") ? item.name : `${item.name} (${item.subtitle})`;
}

export function catalogItemMetadata(kind: CatalogItemKind, item: CatalogCardData): Metadata {
  const path = `${kind.listPath}/${item.slug}`;
  const title = catalogItemTitle(kind, item);
  const description = composeItemDescription(item.name, item.description, item.details?.forWho ?? null);
  return {
    title,
    description,
    alternates: { canonical: path },
    // images는 넣지 않는다: 같은 폴더의 opengraph-image(항목별 이미지)가 쓰이게 한다.
    ...pageOpenGraph({
      path,
      title,
      description,
      type: "article",
      modifiedTime: item.details?.updated,
      images: null,
    }),
  };
}

/** 목록 데이터를 마지막으로 확인한 날(YYYY-MM-DD) */
function lastVerifiedOf(kind: CatalogItemKind): string {
  return kind === MCP_KIND ? getMcpCatalog().lastVerified : getSkillCatalog().lastVerified;
}

/** 제목 아래 한 줄: 저장소 마지막 업데이트 날짜와 우리가 확인한 날짜 */
function Freshness({ updated, verified }: { updated: string | null; verified: string }) {
  return (
    <p className="mt-2 text-caption text-text-secondary">
      {updated ? (
        <>
          마지막 업데이트{" "}
          <time dateTime={updated} className="tabular-nums">
            {formatDate(updated)}
          </time>
          {" · "}
        </>
      ) : null}
      <time dateTime={verified} className="tabular-nums">
        {formatDate(verified)}
      </time>{" "}
      확인
    </p>
  );
}

/** 스킬·MCP 항목 하나의 페이지: 서랍과 같은 상세 본문을 페이지로 보여 준다. */
export function CatalogItemPage({ kind, item }: { kind: CatalogItemKind; item: CatalogCardData }) {
  const path = `${kind.listPath}/${item.slug}`;
  return (
    <div className="pt-5 pb-16 md:pt-8">
      <JsonLd
        data={[
          breadcrumbJsonLd([
            { name: "홈", path: "/" },
            { name: kind.listTitle, path: kind.listPath },
            { name: item.name, path },
          ]),
          softwareSourceCodeJsonLd(item, path),
        ]}
      />
      <Container>
        <Breadcrumb
          items={[
            { label: "홈", href: "/" },
            { label: kind.listTitle, href: kind.listPath },
            { label: item.name },
          ]}
        />
        <article className="mt-5 max-w-prose">
          <p className="text-label font-bold text-text-secondary">
            {kind.kindLabel} · {item.category}
          </p>
          <h1 className="mt-2 text-h2 font-bold text-text-primary md:text-h1">{item.name}</h1>
          <Freshness updated={item.details?.updated ?? null} verified={lastVerifiedOf(kind)} />
          <div className="mt-3">
            <CatalogDetailBody
              item={item}
              headingLevel={2}
              kindLabel={kind.kindLabel}
              tagsLabel={kind.tagsLabel}
              similarHref={(slug) => `${kind.listPath}/${slug}`}
              hideUpdated
            />
          </div>
          {/* 목록 화면은 무거우니 화면에 보이기만 해서는 미리 받지 않고, 누르려는 뜻을 보일 때만 받는다 */}
          <IntentPrefetchLink
            href={kind.listPath}
            className="link mt-8 inline-flex min-h-11 items-center gap-1 text-body-sm"
          >
            <ChevronLeft aria-hidden="true" strokeWidth={1.75} className="size-4" />
            목록으로 돌아가기
          </IntentPrefetchLink>
        </article>
      </Container>
    </div>
  );
}
