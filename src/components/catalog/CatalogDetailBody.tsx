import Link from "next/link";
import { ArrowUpRight, ChevronRight } from "lucide-react";
import { ToolMark } from "@/components/ui/ToolLogo";
import { buttonClasses } from "@/components/ui/Button";
import { formatUpdated, licenseKind, type CatalogCardData, type LicenseKind } from "@/lib/catalog/view";
import { CATALOG_TAG } from "./CatalogCard";
import {
  BeforeBox,
  CanList,
  FirstTry,
  Heading,
  type HeadingLevel,
  LicenseNotice,
  SimilarList,
  StaleNotice,
  StepList,
  SummaryBox,
} from "./CatalogDetailSections";
import { CatalogInstall } from "./CatalogInstall";
import { ConnectorSteps } from "./ConnectorSupport";
import { OriginBadge } from "./OriginBadge";

export interface CatalogDetailBodyProps {
  item: CatalogCardData;
  /** 예: 스킬, MCP, 커넥터 */
  kindLabel: string;
  /** 태그 목록 제목. 예: 쓸 수 있는 곳 */
  tagsLabel?: string;
  /** 서랍: 비슷한 항목을 누르면 그 항목으로 바꾼다 */
  onSelect?: (slug: string) => void;
  /** 항목 페이지: 비슷한 항목을 그 페이지로 가는 링크로 그린다 */
  similarHref?: (slug: string) => string;
  /** 출처 줄 대신 보여 줄 한 줄(커넥터: 공식 안내 확인 날짜) */
  detailNote?: string;
  /** 서랍: 맨 아래 버튼 위에 "이 스킬 페이지로 보기" 링크를 둔다 */
  pageHref?: (slug: string) => string;
  /** 상세 JSON을 받아 오지 못했다 */
  detailsError?: boolean;
  /** 구역 제목의 단계. 서랍은 3(기본), 항목 페이지는 2 */
  headingLevel?: HeadingLevel;
  /** 항목 페이지: 제목 아래 줄에 저장소 업데이트 날짜가 이미 있으므로 메타 줄에서는 뺀다 */
  hideUpdated?: boolean;
}

/** 맨 아래 큰 버튼: 4안 키트 Primary(모서리 12, 큰 크기) */
const BUTTON = buttonClasses("primary", "lg", false, "mt-8 w-full");

function licenseLabel(license: string | null, kind: LicenseKind | null): string | null {
  if (license === null || kind === null) return null;
  if (kind === "none") return "라이선스 없음";
  if (kind === "unclear") return "라이선스 확인 필요";
  return `라이선스: ${license}`;
}

/** 서랍과 항목 페이지가 같이 쓰는 상세 본문(머리말부터 맨 아래 버튼까지). */
export function CatalogDetailBody({
  item,
  kindLabel,
  tagsLabel = "쓸 수 있는 곳",
  onSelect,
  similarHref,
  detailNote,
  pageHref,
  detailsError = false,
  headingLevel = 3,
  hideUpdated = false,
}: CatalogDetailBodyProps) {
  const details = item.details;
  const kind = licenseKind(item.license);
  const hasDetailKind = details !== null || item.detailsUrl !== null;
  const meta = [
    item.sourceLabel,
    licenseLabel(item.license, kind),
    details && !hideUpdated ? `${formatUpdated(details.updated)} 업데이트` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <>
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
      {hasDetailKind ? <TagRow item={item} tagsLabel={tagsLabel} /> : null}
      <p className="mt-5 text-body text-text-primary">{item.description}</p>
      <SummaryBox forWho={details?.forWho ?? null} example={item.example} />
      {details ? (
        <>
          <CanList items={details.can} headingLevel={headingLevel} />
          <StepList steps={details.steps} result={details.result} headingLevel={headingLevel} />
          <BeforeBox items={details.before} headingLevel={headingLevel} />
          <LicenseNotice kind={kind} headingLevel={headingLevel} />
          {item.staleMonths !== null ? (
            <StaleNotice months={item.staleMonths} updated={details.updated} headingLevel={headingLevel} />
          ) : null}
        </>
      ) : item.detailsUrl !== null ? (
        <DetailsPending error={detailsError} pageUrl={pageHref?.(item.slug)} />
      ) : null}

      {item.support ? (
        <SupportSection item={item} headingLevel={headingLevel} />
      ) : (
        <InstallSection item={item} headingLevel={headingLevel} />
      )}

      {details ? <FirstTry details={details} headingLevel={headingLevel} /> : null}
      {!hasDetailKind && item.tags.length > 0 ? <TagList item={item} tagsLabel={tagsLabel} /> : null}

      {onSelect || similarHref ? (
        <SimilarList
          kindLabel={kindLabel}
          items={item.similar}
          onSelect={onSelect}
          hrefOf={similarHref}
          headingLevel={headingLevel}
        />
      ) : null}

      {pageHref && item.detailsUrl !== null ? (
        <p className="mt-8 text-center">
          <Link href={pageHref(item.slug)} className="link inline-flex min-h-11 items-center text-body-sm">
            이 {kindLabel} 페이지로 보기
          </Link>
        </p>
      ) : null}
      <BottomAction item={item} tight={Boolean(pageHref && item.detailsUrl !== null)} />
    </>
  );
}

/** 상세 JSON을 받아 오는 동안(또는 못 받았을 때) 자리를 지키는 줄 */
function DetailsPending({ error, pageUrl }: { error: boolean; pageUrl?: string }) {
  if (error) {
    return (
      <p role="status" className="mt-8 text-body-sm text-text-secondary">
        자세한 내용을 불러오지 못했어요.
        {pageUrl ? (
          <>
            {" "}
            <Link href={pageUrl} className="link">
              페이지에서 열어 보기
            </Link>
          </>
        ) : null}
      </p>
    );
  }
  return (
    <p role="status" className="mt-8 text-body-sm text-text-secondary">
      자세한 내용을 불러오는 중이에요.
    </p>
  );
}

function SupportSection({ item, headingLevel }: { item: CatalogCardData; headingLevel: HeadingLevel }) {
  if (!item.support) return null;
  return (
    <>
      <Heading level={headingLevel} className="mt-8 text-h4 font-bold text-text-primary">
        AI별로 연결하기
      </Heading>
      <ConnectorSteps name={item.name} support={item.support} headingLevel={headingLevel} />
      <section className="mt-5 rounded-card bg-accent-weak px-5 py-4">
        <Heading level={headingLevel} className="text-body font-bold text-text-primary">
          쓰기 전에 알아 둘 것
        </Heading>
        <ul className="mt-2 flex list-disc flex-col gap-1.5 pl-5 text-body-sm text-text-primary">
          <li>연결하면 AI가 그 서비스의 내 자료를 찾아 읽을 수 있어요. 필요 없는 권한은 승인하지 마세요.</li>
          <li>안 쓰면 각 AI의 커넥터(ChatGPT는 플러그인) 화면에서 연결을 끊어요.</li>
        </ul>
      </section>
    </>
  );
}

function InstallSection({ item, headingLevel }: { item: CatalogCardData; headingLevel: HeadingLevel }) {
  return (
    <>
      <Heading level={headingLevel} className="mt-8 text-h4 font-bold text-text-primary">
        {item.external ? "설치하기" : "연결하기"}
      </Heading>
      <CatalogInstall item={item} headingLevel={headingLevel} />
    </>
  );
}

function BottomAction({ item, tight }: { item: CatalogCardData; tight: boolean }) {
  const cls = tight ? buttonClasses("primary", "lg", false, "mt-2 w-full") : BUTTON;
  if (item.external) {
    return (
      <a href={item.href} target="_blank" rel="noopener noreferrer" className={cls}>
        GitHub에서 보기
        <ArrowUpRight aria-hidden="true" strokeWidth={2} className="size-5" />
        <span className="sr-only"> (새 창)</span>
      </a>
    );
  }
  return (
    <Link href={item.href} className={cls}>
      {item.support ? "커넥터 연결 가이드 보기" : "연결 방법 자세히 보기"}
      <ChevronRight aria-hidden="true" strokeWidth={2} className="size-5" />
    </Link>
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

/** 상세 내용이 없는 항목(커넥터 등)은 맨 아래에 태그를 보여 준다 */
function TagList({ item, tagsLabel }: { item: CatalogCardData; tagsLabel: string }) {
  return (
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
  );
}
