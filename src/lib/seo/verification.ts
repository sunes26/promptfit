import type { Metadata } from "next";

export interface VerificationEnv {
  readonly NEXT_PUBLIC_NAVER_SITE_VERIFICATION?: string;
  readonly NEXT_PUBLIC_BING_SITE_VERIFICATION?: string;
}

/**
 * 검색엔진 소유 확인 메타 태그(네이버 서치어드바이저, Bing 웹마스터).
 * 값은 환경변수로만 받고, 비어 있으면 아무것도 내보내지 않는다. 구글 소유 확인은 이 사이트에서 쓰지 않는다.
 */
export function siteVerification(env: VerificationEnv): Metadata["verification"] | undefined {
  const naver = (env.NEXT_PUBLIC_NAVER_SITE_VERIFICATION ?? "").trim();
  const bing = (env.NEXT_PUBLIC_BING_SITE_VERIFICATION ?? "").trim();
  const other: Record<string, string> = {
    ...(naver ? { "naver-site-verification": naver } : {}),
    ...(bing ? { "msvalidate.01": bing } : {}),
  };
  return Object.keys(other).length > 0 ? { other } : undefined;
}
