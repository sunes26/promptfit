import { useId } from "react";

interface BrandMarkProps {
  className?: string;
}

/**
 * "Speech P" 마크(현재 글자색 한 가지). 도형 원본: docs/brand/logo-exploration/speech-p/svg/mark.svg
 * (같은 도형이 src/lib/brand/mark-svg.ts, scripts/build-brand-icons.mjs 에도 있다).
 * 한 화면에 여러 개가 놓여도 mask id가 겹치지 않게 useId로 만든다. useId는 서버 컴포넌트에서도 되므로 "use client"가 필요 없다.
 */
export function BrandMark({ className }: BrandMarkProps) {
  // useId는 ":R1:"·"«r0»" 꼴이라 url(#...)에 안전한 글자만 남긴다.
  const maskId = `brand-mark-${useId().replace(/[^A-Za-z0-9_-]/g, "")}`;
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 100 100"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <defs>
        <mask id={maskId}>
          <rect width="100" height="100" fill="#000" />
          <g fill="#fff" transform="translate(-2 -1)">
            <rect x="24" y="14" width="18" height="58" rx="9" />
            <rect x="33" y="14" width="22" height="25" />
            <circle cx="55" cy="39" r="25" />
            <path d="M24 56 V82 C24 88 29 89 33 85 L46 70 V56 Z" />
          </g>
          <g transform="translate(-2 -1)">
            <rect x="51" y="27" width="8" height="24" rx="4" fill="#000" />
          </g>
        </mask>
      </defs>
      <rect width="100" height="100" mask={`url(#${maskId})`} />
    </svg>
  );
}
