const BLOCK = "rounded-control bg-bg-surface motion-safe:animate-pulse";
const CARD_COUNT = 6;
const LABEL = "내 프롬프트 불러오는 중";

function CardPlaceholder() {
  return (
    <li
      data-testid="vault-skeleton-card"
      className="relative flex min-w-0 flex-col gap-2 rounded-card border border-border-default bg-bg-card p-5"
    >
      <div className="flex items-start justify-between gap-3">
        <div className={`${BLOCK} h-6 w-3/5`} />
        <div className="-mr-2 -mt-2 size-11 shrink-0" />
      </div>
      <div className={`${BLOCK} h-5 w-full`} />
      <div className={`${BLOCK} h-4 w-2/5`} />
    </li>
  );
}

/** 보관함 목록이 준비되기 전 자리. VaultList의 제목 줄·도구 줄·카드 격자와 같은 모양이다. */
export function ListSkeleton() {
  return (
    <div role="status" aria-label={LABEL} className="flex flex-col gap-5 md:gap-6">
      <span className="sr-only">{LABEL}</span>
      <div aria-hidden="true" className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <div className={`${BLOCK} h-8 w-40 md:h-10`} />
          <div className={`${BLOCK} mt-2 h-5 w-full max-w-lg`} />
        </div>
        <div className={`${BLOCK} h-11 w-28 shrink-0 rounded-button`} />
      </div>
      <div aria-hidden="true" className="flex flex-col gap-3 md:flex-row md:items-center md:gap-4">
        <div className={`${BLOCK} h-12 rounded-full md:w-[340px]`} />
        <div className="flex gap-2 overflow-hidden">
          {[0, 1, 2, 3].map((n) => (
            <div key={n} className={`${BLOCK} h-11 w-20 shrink-0 rounded-full`} />
          ))}
        </div>
        <div className={`${BLOCK} h-12 w-36 md:ml-auto`} />
      </div>
      <ul aria-hidden="true" className="grid gap-3 md:grid-cols-2 md:gap-5 lg:grid-cols-3">
        {Array.from({ length: CARD_COUNT }, (_, n) => (
          <CardPlaceholder key={n} />
        ))}
      </ul>
    </div>
  );
}
