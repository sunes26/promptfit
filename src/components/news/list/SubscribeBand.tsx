import { Container } from "@/components/layout/Container";
import { SubscribeAction } from "./SubscribeAction";
import { SUBSCRIBE_COPY as COPY } from "./subscribe-copy";

/**
 * /news 아래 뉴스 브리핑 구독 띠. 시안: Figma '알림 메일 · 시안' 157:625(데스크톱)·157:702(모바일).
 * 실제로 메일을 보낼 수 있을 때만 페이지가 그린다(news/page.tsx). 회원·비회원 처리는 SubscribeAction이 맡는다.
 */
export function SubscribeBand() {
  return (
    <Container as="section" aria-labelledby="news-subscribe-title" className="pb-16 pt-12 md:pb-24 md:pt-14">
      <div className="grid gap-6 rounded-panel border border-border-default bg-bg-surface p-6 md:grid-cols-2 md:items-center md:gap-12 md:p-10">
        <div>
          <p className="inline-block rounded-full border border-accent-border bg-white px-3 py-1 text-label font-semibold text-accent-strong">
            {COPY.tag}
          </p>
          <h2
            id="news-subscribe-title"
            className="mt-3 text-[1.375rem] font-extrabold leading-[1.35] tracking-[-0.03em] text-text-primary md:text-h2"
          >
            {COPY.title}
          </h2>
          <p className="mt-3 text-body-sm text-text-secondary">{COPY.body}</p>
        </div>
        <SubscribeAction />
      </div>
    </Container>
  );
}
