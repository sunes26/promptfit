import Script from "next/script";

interface GoogleAnalyticsProps {
  /** 측정 ID. 기본값은 NEXT_PUBLIC_GA_ID. */
  readonly measurementId?: string;
}

const GA_ID_PATTERN = /^G-[A-Z0-9]{4,20}$/;

/**
 * GA4 스니펫. 측정 ID가 없으면 아무것도 그리지 않는다.
 * Consent Mode 기본값: 분석 저장은 허용, 광고 저장·광고용 사용자 데이터·광고 개인화는 거부.
 */
export function GoogleAnalytics({
  measurementId = process.env.NEXT_PUBLIC_GA_ID,
}: GoogleAnalyticsProps) {
  if (!measurementId || !GA_ID_PATTERN.test(measurementId)) return null;

  const init = `
window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
window.gtag = gtag;
gtag('consent', 'default', {
  ad_storage: 'denied',
  analytics_storage: 'granted',
  ad_user_data: 'denied',
  ad_personalization: 'denied'
});
gtag('js', new Date());
gtag('config', '${measurementId}');`;

  return (
    <>
      <Script id="ga-init" strategy="afterInteractive" dangerouslySetInnerHTML={{ __html: init }} />
      <Script
        id="ga-loader"
        strategy="afterInteractive"
        src={`https://www.googletagmanager.com/gtag/js?id=${measurementId}`}
      />
    </>
  );
}
