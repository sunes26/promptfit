import { Container } from "@/components/layout/Container";

const PILL = "매주 월요일 발행 · 주간 AI 트렌드 뉴스레터";
const INTRO =
  "원하는 주차 카드를 선택하면 해당 주간의 핵심 AI 뉴스 8~10개를 한눈에 보기 쉽게 정리된 전체 브리핑 페이지에서 읽어볼 수 있어요.";

export function NewsListHero() {
  return (
    <Container as="section" className="pt-10 pb-8 md:pt-14 md:pb-10">
      <p className="inline-flex items-center gap-1.5 rounded-full bg-accent-weak px-3 py-1 text-label font-semibold text-accent-strong">
        <span aria-hidden="true" className="size-1.5 rounded-full bg-accent" />
        {PILL}
      </p>
      <h1 className="mt-4 text-[2rem] font-extrabold leading-[1.3] tracking-[-0.03em] text-text-primary md:text-[2.75rem]">
        이번 주 꼭 알아야 할
        <br />
        AI 최신소식
      </h1>
      <p className="mt-4 max-w-[680px] text-body-sm text-text-secondary md:text-body">{INTRO}</p>
    </Container>
  );
}
