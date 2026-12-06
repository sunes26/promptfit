"use client";

import { ChevronRight } from "lucide-react";
import { CopyButton } from "@/components/content/CopyButton";
import type { CatalogDetails, CatalogSimilar } from "@/lib/catalog/view";

/** 할 수 있는 일: 점 목록 */
export function CanList({ items }: { items: readonly string[] }) {
  return (
    <section className="mt-8">
      <h3 className="text-h4 font-bold text-text-primary">할 수 있는 일</h3>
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
export function StepList({ steps, result }: { steps: readonly string[]; result: string }) {
  return (
    <section className="mt-8">
      <h3 className="text-h4 font-bold text-text-primary">이렇게 써요</h3>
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
export function BeforeBox({ items }: { items: readonly string[] }) {
  if (items.length === 0) return null;
  return (
    <section className="mt-5 rounded-card bg-accent-weak px-5 py-4">
      <h3 className="text-body font-bold text-text-primary">쓰기 전에 알아 둘 것</h3>
      <ul className="mt-2 flex list-disc flex-col gap-1.5 pl-5 text-body-sm text-text-primary">
        {items.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
    </section>
  );
}

/** 설치한 뒤 처음 해 보기: 사용법 한 줄, 첫 부탁 문장과 복사 버튼, 잘 됐는지 확인하는 법 */
export function FirstTry({ details }: { details: CatalogDetails }) {
  return (
    <section className="mt-8">
      <h3 className="text-h4 font-bold text-text-primary">설치한 뒤 처음 해 보기</h3>
      <p className="mt-2 text-body-sm text-text-secondary">{details.firstHint}</p>
      <p className="mt-3 whitespace-pre-line break-words rounded-card bg-bg-surface px-5 py-4 text-body-sm font-medium text-text-primary">
        {details.firstPrompt}
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <CopyButton
          text={details.firstPrompt}
          tool="claude"
          label="첫 부탁 복사"
        />
        {details.check ? <p className="min-w-0 flex-1 text-caption text-text-secondary">{details.check}</p> : null}
      </div>
    </section>
  );
}

/** 비슷한 항목: 누르면 서랍 내용이 그 스킬로 바뀐다 */
export function SimilarList({
  kindLabel,
  category,
  items,
  onSelect,
}: {
  kindLabel: string;
  category: string;
  items: readonly CatalogSimilar[];
  onSelect: (slug: string) => void;
}) {
  if (items.length === 0) return null;
  return (
    <section className="mt-8">
      <h3 className="text-label font-bold text-text-secondary">
        비슷한 {kindLabel} · {category}
      </h3>
      <ul className="mt-1">
        {items.map((s) => (
          <li key={s.slug} className="border-b border-border-default">
            <button
              type="button"
              onClick={() => onSelect(s.slug)}
              className="flex min-h-11 w-full items-center gap-3 py-3 text-left hover:text-accent-strong"
            >
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-baseline gap-x-2">
                  <span className="text-body-sm font-bold">{s.name}</span>
                  <span className="text-caption text-text-secondary">{s.subtitle}</span>
                </span>
                <span className="mt-0.5 block text-caption text-text-secondary">{s.description}</span>
              </span>
              <ChevronRight aria-hidden="true" strokeWidth={1.75} className="size-5 shrink-0 text-text-secondary" />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
