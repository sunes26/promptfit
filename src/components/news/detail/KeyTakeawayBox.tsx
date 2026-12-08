interface KeyTakeawayBoxProps {
  bullets: readonly string[];
}

export function KeyTakeawayBox({ bullets }: KeyTakeawayBoxProps) {
  return (
    <section
      aria-labelledby="news-key-takeaway"
      className="rounded-[16px] border border-accent-border/60 bg-accent-weak p-[18px] md:border-accent/25 md:px-7 md:py-6"
    >
      <h2
        id="news-key-takeaway"
        className="flex items-center gap-2 text-[0.8125rem] font-bold leading-[1.4] tracking-[0.02em] text-accent md:text-body-sm md:leading-normal md:tracking-normal"
      >
        <span aria-hidden="true" className="hidden size-2 rounded-full bg-accent md:block" />
        핵심 3줄 요약
      </h2>
      <ul className="mt-3 flex flex-col gap-3">
        {bullets.map((bullet) => (
          <li key={bullet} className="flex items-start gap-2 md:gap-2.5">
            <span aria-hidden="true" className="mt-2 size-1.5 md:mt-[9px] shrink-0 rounded-full bg-accent" />
            <span className="text-[0.875rem] font-medium leading-[1.55] text-text-primary md:text-body-sm">{bullet}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
