import type { ReactNode } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { CopyButton } from "@/components/content/CopyButton";
import { formatDate, type CatalogDetails, type CatalogSimilar, type LicenseKind } from "@/lib/catalog/view";

export type HeadingLevel = 2 | 3;
/** 구역 아래 소제목 단계(구역보다 한 단계 아래) */
export type SubHeadingLevel = 3 | 4;

/** 구역 제목의 한 단계 아래 */
export function subLevel(level: HeadingLevel): SubHeadingLevel {
  return level === 2 ? 3 : 4;
}

/** 구역 제목. 서랍은 h3(제목이 h2), 항목 페이지는 h2(제목이 h1)로 그린다. 소제목은 h3·h4. */
export function Heading({
  level = 3,
  className,
  children,
}: {
  level?: HeadingLevel | SubHeadingLevel;
  className: string;
  children: ReactNode;
}) {
  const Tag = level === 2 ? "h2" : level === 3 ? "h3" : "h4";
  return <Tag className={className}>{children}</Tag>;
}

interface HeadingProps {
  headingLevel?: HeadingLevel;
}

/** 할 수 있는 일: 점 목록 */
export function CanList({ items, headingLevel }: { items: readonly string[] } & HeadingProps) {
  return (
    <section className="mt-8">
      <Heading level={headingLevel} className="text-h4 font-bold text-text-primary">
        할 수 있는 일
      </Heading>
      <ul className="mt-3 flex list-disc flex-col gap-2 pl-5 text-body-sm text-text-primary marker:text-text-tertiary">
        {items.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
    </section>
  );
}

/** 이런 분께 + 이럴 때 써요: 회색 상자 하나에 두 줄 */
export function SummaryBox({ forWho, example }: { forWho: string | null; example: string }) {
  return (
    <dl className="mt-5 flex flex-col gap-3 rounded-card bg-bg-surface px-5 py-4">
      {forWho ? (
        <div>
          <dt className="text-label text-text-secondary">이런 분께 좋아요</dt>
          <dd className="mt-0.5 text-body-sm font-semibold text-text-primary">{forWho}</dd>
        </div>
      ) : null}
      <div>
        <dt className="text-label text-text-secondary">이럴 때 써요</dt>
        <dd className="mt-0.5 text-body font-semibold text-text-primary">&ldquo;{example}&rdquo;</dd>
      </div>
    </dl>
  );
}

/** 이렇게 써요: 번호 단계와 마지막에 받는 결과물 */
export function StepList({
  steps,
  result,
  headingLevel,
}: { steps: readonly string[]; result: string } & HeadingProps) {
  return (
    <section className="mt-8">
      <Heading level={headingLevel} className="text-h4 font-bold text-text-primary">
        이렇게 써요
      </Heading>
      <ol className="mt-3 flex flex-col gap-2.5">
        {steps.map((line, i) => (
          <li key={line} className="flex gap-3 text-body-sm text-text-primary">
            <span
              aria-hidden="true"
              className="grid size-6 shrink-0 place-items-center rounded-full bg-accent-weak text-label font-bold text-accent-strong"
            >
              {i + 1}
            </span>
            <span className="min-w-0 pt-0.5">{line}</span>
          </li>
        ))}
      </ol>
      <p className="mt-4 rounded-control border border-border-default px-4 py-3 text-body-sm text-text-primary">
        <span className="font-bold">결과물 </span>
        {result}
      </p>
    </section>
  );
}

/** 쓰기 전에 알아 둘 것: 옅은 파랑 상자. 내용이 없으면 그리지 않는다 */
export function BeforeBox({ items, headingLevel }: { items: readonly string[] } & HeadingProps) {
  if (items.length === 0) return null;
  return (
    <section className="mt-5 rounded-card bg-accent-weak px-5 py-4">
      <Heading level={headingLevel} className="text-body font-bold text-text-primary">
        쓰기 전에 알아 둘 것
      </Heading>
      <ul className="mt-2 flex list-disc flex-col gap-1.5 pl-5 text-body-sm text-text-primary">
        {items.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
    </section>
  );
}

const LICENSE_NOTICE: Record<Exclude<LicenseKind, "standard">, { title: string; body: string }> = {
  none: {
    title: "라이선스가 없는 저장소예요",
    body: "혼자 써 보는 건 괜찮지만, 고쳐서 다시 나누거나 회사 일에 쓰기 전에는 만든 사람에게 먼저 물어보세요.",
  },
  unclear: {
    title: "라이선스를 직접 확인하세요",
    body: "표준 라이선스가 아니거나 확인되지 않았어요. 회사 일에 쓰기 전에 저장소의 LICENSE 파일을 읽어 보세요.",
  },
};

/** 라이선스가 없거나 확인이 필요할 때 보이는 안내 상자 */
export function LicenseNotice({ kind, headingLevel }: { kind: LicenseKind | null } & HeadingProps) {
  if (kind === null || kind === "standard") return null;
  const { title, body } = LICENSE_NOTICE[kind];
  return (
    <section className="mt-5 rounded-card border border-border-default bg-bg-surface px-5 py-4">
      <Heading level={headingLevel} className="text-body font-bold text-text-primary">
        {title}
      </Heading>
      <p className="mt-2 text-body-sm text-text-primary">{body}</p>
    </section>
  );
}

/** 오래 업데이트가 없을 때 보이는 안내 상자 */
export function StaleNotice({
  months,
  updated,
  headingLevel,
}: { months: number; updated: string } & HeadingProps) {
  return (
    <section className="mt-5 rounded-card border border-border-default bg-bg-surface px-5 py-4">
      <Heading level={headingLevel} className="text-body font-bold text-text-primary">
        {months}개월 넘게 업데이트가 없어요
      </Heading>
      <p className="mt-2 text-body-sm text-text-primary">
        마지막 업데이트는 {formatDate(updated)}이에요. 지금 쓰는 AI 앱에서도 잘 되는지 작은 부탁으로 먼저
        시험해 보세요.
      </p>
    </section>
  );
}

/** 설치한 뒤 처음 해 보기: 사용법 한 줄, 첫 부탁 문장과 복사 버튼, 잘 됐는지 확인하는 법 */
export function FirstTry({ details, headingLevel }: { details: CatalogDetails } & HeadingProps) {
  return (
    <section className="mt-8">
      <Heading level={headingLevel} className="text-h4 font-bold text-text-primary">
        설치한 뒤 처음 해 보기
      </Heading>
      <p className="mt-2 text-body-sm text-text-secondary">{details.firstHint}</p>
      <p className="mt-3 whitespace-pre-line break-words rounded-card bg-bg-surface px-5 py-4 text-body-sm font-medium text-text-primary">
        {details.firstPrompt}
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <CopyButton text={details.firstPrompt} tool="claude" label="첫 부탁 복사" />
        {details.check ? (
          <p className="min-w-0 flex-1 text-caption text-text-secondary">{details.check}</p>
        ) : null}
      </div>
    </section>
  );
}

/** 비슷한 항목: 서랍에서는 누르면 내용이 그 항목으로 바뀌고(onSelect), 항목 페이지에서는 그 페이지로 가는 링크(hrefOf)다 */
export function SimilarList({
  kindLabel,
  items,
  onSelect,
  hrefOf,
  headingLevel,
}: {
  kindLabel: string;
  items: readonly CatalogSimilar[];
  onSelect?: (slug: string) => void;
  hrefOf?: (slug: string) => string;
} & HeadingProps) {
  if (items.length === 0 || (!onSelect && !hrefOf)) return null;
  return (
    <section className="mt-8">
      <Heading level={headingLevel} className="text-label font-bold text-text-secondary">
        비슷한 {kindLabel}
      </Heading>
      <ul className="mt-1">
        {items.map((s) => (
          <li key={s.slug} className="border-b border-border-default">
            {hrefOf ? (
              <Link href={hrefOf(s.slug)} className={SIMILAR_ROW}>
                <SimilarBody item={s} />
              </Link>
            ) : (
              <button type="button" onClick={() => onSelect?.(s.slug)} className={`${SIMILAR_ROW} text-left`}>
                <SimilarBody item={s} />
              </button>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

const SIMILAR_ROW = "flex min-h-11 w-full items-center gap-3 py-3 hover:text-accent-strong";

function SimilarBody({ item }: { item: CatalogSimilar }) {
  return (
    <>
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-baseline gap-x-2">
          <span className="text-body-sm font-bold">{item.name}</span>
          <span className="text-caption text-text-secondary">{item.subtitle}</span>
        </span>
        <span className="mt-0.5 block text-caption text-text-secondary">{item.description}</span>
      </span>
      <ChevronRight aria-hidden="true" strokeWidth={1.75} className="size-5 shrink-0 text-text-secondary" />
    </>
  );
}
