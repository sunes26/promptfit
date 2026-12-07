/**
 * "Speech P" 브랜드 마크의 SVG 문자열 빌더. 공유 이미지(next/og)처럼 JSX 컴포넌트를 못 쓰는 곳에서 쓴다.
 * 기하의 원본은 docs/brand/logo-exploration/speech-p/svg/mark.svg 이다(같은 도형이
 * src/components/layout/BrandMark.tsx 와 scripts/build-brand-icons.mjs 에도 있으니 함께 고친다).
 */

/** 브랜드 파랑(= CSS 토큰 --color-accent). */
export const BRAND_BLUE = "#2f6bf2";

/** 마크 좌표계(100x100) 안에서 시각 중심을 맞추려고 옮기는 값. mark.svg 와 같다. */
const MARK_SHIFT = "translate(-2 -1)";

/** 마크 도형: 흰 영역(P 본체 + 말꼬리)과 그 안에서 뚫리는 커서 막대. */
const MARK_SHAPES =
  `<rect width="100" height="100" fill="#000"/>` +
  `<g fill="#fff" transform="${MARK_SHIFT}">` +
  `<rect x="24" y="14" width="18" height="58" rx="9"/>` +
  `<rect x="33" y="14" width="22" height="25"/>` +
  `<circle cx="55" cy="39" r="25"/>` +
  `<path d="M24 56 V82 C24 88 29 89 33 85 L46 70 V56 Z"/>` +
  `</g>` +
  `<g transform="${MARK_SHIFT}"><rect x="51" y="27" width="8" height="24" rx="4" fill="#000"/></g>`;

function maskDefs(maskId: string): string {
  return `<defs><mask id="${maskId}">${MARK_SHAPES}</mask></defs>`;
}

/** 마크 하나를 `fill` 색으로 칠한 SVG 한 장(viewBox 0 0 100 100). */
export function markSvg(fill: string, maskId = "b-m"): string {
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="${fill}">` +
    `${maskDefs(maskId)}<rect width="100" height="100" mask="url(#${maskId})"/></svg>`
  );
}

/** 파란 둥근 사각 + 흰 마크(app-icon-blue.svg 와 같은 비율). `radius`는 100 기준 모서리 반지름. */
export function appIconSvg(radius = 22): string {
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">` +
    `<rect width="100" height="100" rx="${radius}" fill="${BRAND_BLUE}"/>` +
    `<g fill="#fff" transform="translate(14 14) scale(.72)">${maskDefs("ai-m")}` +
    `<rect width="100" height="100" mask="url(#ai-m)"/></g></svg>`
  );
}

/** SVG 문자열을 <img src>에 넣을 수 있는 data URI로 바꾼다. SVG는 ASCII라 btoa가 Node·Edge 둘 다에서 된다. */
export function svgDataUri(svg: string): string {
  return `data:image/svg+xml;base64,${btoa(svg)}`;
}
