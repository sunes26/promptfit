interface NewsDetailBodyProps {
  paragraphs: readonly string[];
}

export function NewsDetailBody({ paragraphs }: NewsDetailBodyProps) {
  return (
    <section aria-labelledby="news-detail-body" className="flex flex-col gap-3 md:gap-5">
      <h2 id="news-detail-body" className="text-[1.125rem] font-bold leading-[1.4] tracking-[-0.01em] text-text-primary md:text-[1.375rem] md:leading-normal md:tracking-normal">
        상세 내용
      </h2>
      {paragraphs.map((paragraph) => (
        <p key={paragraph} className="text-[0.9375rem] leading-[1.75] text-text-secondary md:text-body md:leading-[1.8] md:text-[#3b455c]">
          {paragraph}
        </p>
      ))}
    </section>
  );
}
