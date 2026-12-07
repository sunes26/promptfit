# 프롬핏 로고 — Speech P (확정: B · Cursor, 2026-12-07)

`index.html`을 열면 3안 비교와 에셋 세트를 볼 수 있다. 사이트에는 아직 적용 전이다.

## 형태

- 말풍선 꼬리가 달린 P. 볼 안의 세로 커서 구멍은 "프롬프트 입력창"을 뜻한다.
- viewBox `0 0 100 100`, 단색, `fill="currentColor"`(마스크 방식).
- 획: 기둥 폭 18, 볼 외경 r25, 커서 구멍 8×24 rx4.

## 파일 (`svg/`)

| 파일 | 용도 | 적용 위치 제안 |
|---|---|---|
| `mark.svg` | 기본 마크. currentColor | `src/components/layout/Logo.tsx`의 "P" 상자 대체 (인라인 SVG) |
| `favicon.svg` | 파랑 배경 + 16px 전용으로 보정한 마크 | `src/app/icon.svg` 교체 |
| `app-icon-blue.svg` / `app-icon-ink.svg` | rx22 둥근 사각 앱 아이콘 | `apple-icon`, PWA 아이콘, OG 이미지 소스 |
| `lockup-ink.svg` / `lockup-white.svg` | 마크 + "프롬핏" 워드마크 | 문서·외부 자료용. 사이트 헤더는 텍스트 워드마크 유지 권장 |
| `option-*.svg` | 비교용 3안 (A/B/C) | 적용 대상 아님 |

## 색

- 파랑 `#2f6bf2` (accent), 잉크 `#16203a`. 다른 색 추가 없음.
- 헤더: 파랑 둥근 사각(현재 Logo.tsx 상자 그대로) 안에 흰 마크, 또는 상자 없이 잉크 마크.

## 적용 시 주의

1. **마스크 id 충돌**: 같은 페이지에 인라인 SVG를 여러 번 넣으면 `mask id`가 겹친다. React에선 `useId()`로 id를 만들어 넣을 것.
2. **최소 크기**: 기본 마크는 20px 이상. 그보다 작으면 `favicon.svg` 형태를 쓴다.
3. **락업의 워드마크**는 SVG `<text>`라 Pretendard가 없는 환경에선 글꼴이 바뀐다. 외부 배포용이면 글자를 아웃라인(path)으로 바꿀 것.
4. **모션(선택)**: 커서 구멍만 `steps(1)`로 1.1초 간격 깜빡임. 마스크 안 요소라 브라우저별로 동작을 확인하고, `prefers-reduced-motion`에선 끌 것.
5. OG 이미지(`src/app/opengraph-image.tsx`)도 지금 "P" 상자를 쓴다면 같이 바꿀 것.
