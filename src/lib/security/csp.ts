/**
 * Content-Security-Policy 문자열 조립. next.config.ts가 강제 헤더(Content-Security-Policy)로 내보낸다.
 * 위반은 브라우저 개발자 도구 콘솔에서만 확인한다. report-uri/report-to는 쓰지 않는다.
 *
 * nonce를 쓰지 않는 이유: Next 공식 안내(node_modules/next/dist/docs/app/guides/content-security-policy.md)대로
 * nonce는 모든 페이지를 동적 렌더링으로 바꿔야 하고 Partial Prerendering(cacheComponents의 정적 셸)과 함께 쓸 수 없다.
 * 이 사이트는 정적 셸·CDN 캐시에 기대므로 같은 문서의 'Without Nonces' 방식('unsafe-inline')을 따른다.
 * 그 대신 외부 출처는 아래 목록만 열어 둔다.
 */

export type CspDirectives = Readonly<Record<string, readonly string[]>>;

const GOOGLE_TAG_MANAGER = "https://www.googletagmanager.com";
const GA_COLLECT = ["https://*.google-analytics.com", "https://*.analytics.google.com", GOOGLE_TAG_MANAGER];

/** 지시어 맵 -> 헤더 값. 빈 배열은 값 없는 지시어(예: upgrade-insecure-requests)로 출력한다. */
export function serializeCsp(directives: CspDirectives): string {
  return Object.entries(directives)
    .map(([name, values]) => (values.length > 0 ? `${name} ${values.join(" ")}` : name))
    .join("; ");
}

export function buildCspDirectives(isProduction: boolean): CspDirectives {
  return {
    // 기본값: 같은 출처만. 아래에서 필요한 지시어만 따로 연다.
    "default-src": ["'self'"],
    // 스크립트: Next 부트스트랩/flight 인라인(self.__next_f.push), PromptList VIEW_BOOT_SCRIPT,
    // GoogleAnalytics ga-init 인라인 때문에 'unsafe-inline' 필요(정적 셸이라 nonce를 못 씀).
    // gtag.js는 googletagmanager에서 로드. 개발 모드는 React 디버깅용 eval 필요.
    "script-src": [
      "'self'",
      "'unsafe-inline'",
      GOOGLE_TAG_MANAGER,
      ...(isProduction ? [] : ["'unsafe-eval'"]),
    ],
    // 스타일: Tailwind 정적 CSS는 self, React style 속성과 Next 인라인 스타일 때문에 'unsafe-inline'.
    "style-src": ["'self'", "'unsafe-inline'"],
    // 이미지: 로컬 /img, 인라인 SVG(data:), blob:, 뉴스·콘텐츠의 외부 https 이미지, GA 비콘 픽셀.
    "img-src": ["'self'", "data:", "blob:", "https:"],
    // 글꼴: Pretendard 서브셋 등 로컬 woff2(next/font 포함)만. data: 인라인 폰트 대비.
    "font-src": ["'self'", "data:"],
    // 네트워크: 같은 출처 API, Supabase REST/Auth(OAuthButtons의 /auth/v1/settings 포함)와 Realtime(wss),
    // GA4 수집 엔드포인트. 개발 모드는 HMR 웹소켓(ws:/wss:).
    "connect-src": [
      "'self'",
      "https://*.supabase.co",
      "wss://*.supabase.co",
      ...GA_COLLECT,
      ...(isProduction ? [] : ["ws:", "wss:"]),
    ],
    // 임베드: LessonVideo의 YouTube(개인정보 보호 도메인)만.
    "frame-src": ["https://www.youtube-nocookie.com"],
    // 미디어: 로컬 파일과 blob:.
    "media-src": ["'self'", "blob:"],
    // 웹 앱 매니페스트(src/app/manifest.ts).
    "manifest-src": ["'self'"],
    // 워커: Next가 blob: 워커를 쓸 수 있어 허용. 서비스 워커 코드는 없음.
    "worker-src": ["'self'", "blob:"],
    // 플러그인 금지.
    "object-src": ["'none'"],
    // <base> 주입으로 상대 경로를 가로채는 공격 차단.
    "base-uri": ["'self'"],
    // 폼 제출은 자기 사이트(/search, 서버 액션)만. OAuth는 JS 리다이렉트라 영향 없음.
    "form-action": ["'self'"],
    // 다른 사이트가 이 사이트를 iframe에 넣지 못하게. X-Frame-Options: SAMEORIGIN과 같은 뜻.
    "frame-ancestors": ["'self'"],
  };
}

export function buildCsp(isProduction: boolean): string {
  return serializeCsp(buildCspDirectives(isProduction));
}
