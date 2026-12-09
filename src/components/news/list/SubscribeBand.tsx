import { Container } from "@/components/layout/Container";
import { SubscribeForm } from "./SubscribeForm";

/** 현재 구독자 수(표시용 상수). */
export const SUBSCRIBER_COUNT = 18400;

export function SubscribeBand() {
  return (
    <Container as="section" className="pb-16 pt-12 md:pb-24 md:pt-14">
      <div className="grid gap-8 rounded-panel border border-border-default bg-bg-surface p-6 md:grid-cols-2 md:items-center md:gap-12 md:p-10">
        <div>
          <p className="inline-block rounded-full border border-accent-border bg-white px-3 py-1 text-label font-semibold text-accent-strong">
            매주 월요일 오전 8시 발송
          </p>
          <h2 className="mt-4 text-[1.625rem] font-extrabold leading-[1.3] tracking-[-0.03em] text-text-primary md:text-h2">
            다음 주 AI 최신소식도 메일함으로 받아보세요
          </h2>
          <p className="mt-3 text-body-sm text-text-secondary">
            복잡한 논문과 해외 빅테크 발표를 10개 이상의 깔끔한 카드 브리핑으로 정리해 보내드려요. 현재{" "}
            <strong className="font-bold text-text-primary">
              {SUBSCRIBER_COUNT.toLocaleString("en-US")}명
            </strong>
            의 실무자가 함께 읽고 있어요.
          </p>
        </div>
        <SubscribeForm />
      </div>
    </Container>
  );
}
