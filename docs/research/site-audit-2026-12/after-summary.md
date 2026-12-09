# 프롬핏 성능 측정 — after (현재 작업 트리 빌드)

측정 대상: `audit-copy`(Next 16.5.0 / Turbopack / cacheComponents, `next build` 후 `next start -p 3302`). 원본 폴더·3300 서버는 건드리지 않았다.

## 0. 측정 환경
- 기계: AMD Ryzen 7 9800X3D(8코어/16스레드), RAM 61.7GB, Windows 11. Node v22.20.0, npm 11.10.1.
- 서버: 로컬 프로덕션(`next start`, 같은 PC, 네트워크 지연 0). 아래 TTFB 2~5ms는 **프리렌더된 정적 응답을 로컬에서 받은 값**이라 실서버(Vercel 등) 값이 아니다.
- Chrome: 시스템 Chrome 158.0.8127.108(headless). Lighthouse 12.8.2(npx 대신 `measure/`에 설치), 성능 카테고리만.
  - 모바일 = 기본 프리셋: 시뮬레이티드 스로틀링(Slow 4G 상당 RTT 150ms / 1638Kbps, CPU x4), benchmarkIndex ≈5000. 14개 라우트 전부 **3회 중앙값**(점수는 개별값 병기).
  - 데스크톱 = `--preset=desktop` 상당(RTT 40ms / 10240Kbps, CPU x1), 라우트당 **1회**.
  - 시뮬레이티드 방식이라 LCP가 실제 관찰값과 크게 다르다(예: 홈 LH 3.6s vs 스로틀 없는 실제 368ms, 실제 Slow4G+CPU4x 1.3~1.5s). 절대값보다 라우트 간 상대 비교용.
- Playwright 수집(요청 목록·CLS 출처)은 스로틀링 없음, 모바일 뷰포트 412x823 DPR1.75. 폰트 교체 실험만 Slow 4G(1.6Mbps/150ms)+CPU x4를 CDP로 적용.
- 환경 변수 상태(값은 기록 안 함): Supabase URL/키 **설정됨**, `NEXT_PUBLIC_GA_ID` **비어 있음**, 플래그 4종 설정됨.
- **게시판은 "실제(Supabase) 모드"**: `/board`가 시드 글(숫자 id)이 아니라 DB를 읽고, 현재 글 0건("전체 0"), `/board/1`은 404. 그래서 **게시판 상세는 측정 불가**(DB에 글이 없음; 시드 id로는 404). 서버 로그에 [board] 오류 없음 → DB 연결 자체는 성공한 빈 목록으로 판단. `/board` 렌더가 서버에서 Supabase(외부)를 읽으므로 /board 요청 총 약 50회(LH 4 + curl 7 + Playwright·실험 몇 회)가 사용자 Supabase 프로젝트에 읽기 요청을 발생시켰다(그 외 외부 사이트 요청 없음).
- 한계: 라우트당 LH 모바일 3회는 중앙값일 뿐 분산이 작아(점수 ±3) 통계적 유의성은 낮음. 서버 단일 인스턴스·워밍 후 값.

## 1. 핵심 결과
1. **가장 느린 라우트(LH 모바일 LCP)**: `/news/2026-12-1w` 4.58s(점수 84), 다음이 `/courses/beginner/first-chat` 4.21s(81, 점수 최저), `/news/2026-12-1w/1` 4.20s. 나머지 11개는 3.6~4.1s, 점수 87~90. 데스크톱은 전 라우트 99~100점.
2. `/news/2026-12-1w` 원인 후보: **LCP 이미지(첫 뉴스 카드)가 `loading="lazy"`, fetchpriority 없음**(LH `lcp-lazy-loaded` 실패, 이 라우트만). LCP 분해: 로드 지연 3.46s. 이 라우트만 `uses-responsive`류 이미지 감사에서 13KB 절감 항목도 있음.
3. `/courses/beginner/first-chat` 원인: **CLS 0.140**(모바일 3회 모두, 데스크톱 0.033). 지연 마운트되는 클라이언트 컴포넌트(`SafetyGateBanner`·`PrerequisiteNote`는 `hydrated` 전엔 `null` 반환)가 `LessonHeader` 위에 끼어들며 헤더가 y=146→301(155px) 아래로 밀림. **폰트와 무관**(폰트 차단 시에도 동일 0.14).
4. 전 라우트 공통: 첫 로드 JS gzip 286~314KB(해제 0.96~1.04MB), 이 중 공통 청크 10개가 280KB. Lighthouse `unused-javascript` 105~130KB 절감 가능(공통 Supabase 청크가 82% 미사용).
5. 렌더링 차단 CSS 1개(`0mun8kf0ebnxt.css`, gzip 32KB, LH 추정 303ms). 이 안의 `Pretendard Variable` @font-face 92개가 gzip 약 14KB(44%).
6. HTML 압축은 gzip만(br 미사용, Next 기본). 정적 청크는 `immutable 1년`, 이미지(`/images`)는 1일+SWR 7일.
7. 외부 도메인 요청: 홈·강의·뉴스·게시판·프롬프트는 **0건**(GA 미로드 정상). **`/login`만** `rzboozmzultnpyhtilmk.supabase.co/auth/v1/settings`를 로드 때 3번 요청(그중 같은 URL 2번 중복 Fetch).

## 2. P-01 / P-02 / P-04 / P-05 판정

| 항목 | 판정 | 근거 |
|---|---|---|
| **P-01** 공통 청크에 Supabase 클라이언트 | **확정** | `3164d5rbkcluy.js`(해제 253KiB / **gzip 66.5KiB**, 서버 실전송 68,300B)가 **모든 라우트(404 포함)의 HTML이 참조**. 내부 문자열: `@supabase` 56회, `GoTrue` 3, `gotrue-js` 5, `createBrowserClient` 5, `supabase.co` 4, `realtime`/`RealtimeClient` 2, `WebSocket` 23, `onAuthStateChange` 4. 원인 코드: `src/components/layout/AuthStatus.tsx`(`"use client"`, Header가 모든 페이지에서 렌더)가 `createSupabaseBrowserClient`를 정적 import. LH도 홈에서 이 청크를 `unused-javascript` 55/67KB 낭비로 지목. (Supabase 문자열이 든 청크는 이것 하나뿐.) 참고: 로그인 안 한 홈 방문은 네트워크 요청은 안 발생(외부 0건) — 비용은 **다운로드·파싱 바이트**. |
| **P-02** 뉴스 PNG 9장 | **기각(전송 바이트 기준)** | `/news/2026-12-1w`에서 실제 전송은 **image/avif**, w=750: 3.1~17.0KB(합 66KB). 원본 PNG는 175~757KB(합 3.2MB)인데 사용자에게 가지 않음. Accept에 avif 없으면 webp 8.5~27KB, 둘 다 없으면 PNG 계열 최적화본 44~102KB(비현대 브라우저 한정). 최초 변환(캐시 미스) 지연은 w=384 26~33ms, w=1200 42~91ms로 작음. 남는 이슈: (a) 저장소·배포물에 PNG 3.2MB(사용자 비용 아님), (b) 첫 이미지가 lazy라 LCP가 늦음(위 1-2), (c) LH 이미지 절감 13KB는 `item-5` 750x399 표시 대비 크기 항목. |
| **P-04** 동적 서브셋 폰트가 실제로 폰트 파일을 추가 요청하나 | **부분 확정** | 사이트 서브셋(`PretendardSubset.woff2` 170KB, preload, High)에 **없는 글자가 페이지에 있을 때만** `Pretendard Variable.subset.N.woff2`(27KB 안팎, VeryHigh)가 추가됨. 측정: `/news` 폰트 2개(193KB), `/news/2026-12-1w` 3개(219KB, 추가 2개 27.5+26.8KB), `/news/2026-12-1w/1` 2개. 나머지 11개 라우트는 1개. 서브셋 cmap 대조로 누락 글자 확인: `/news`=「빅」, `/news/2026-12-1w`=「컷」「펌」, `/news/2026-12-1w/1`=「컷」(강의 first-chat의 「컵」은 눈에 보이는 위치에서 실제 요청은 없었음). 즉 뉴스 데이터 갱신 뒤 서브셋을 다시 만들지 않아 생긴 추가 요청. |
| **P-05** 전역 CSS의 동적 서브셋 @font-face와 폰트 교체 layout shift | **CSS 비용은 확정, layout shift는 기각** | CSS 1개(해제 146KB / gzip 32.5KB, 렌더 차단)에 `@font-face` 93개(Pretendard Variable 92개, 해제 48.7KB / gzip 약 14.2KB). 단 선언만으로 파일을 받지는 않음(위 P-04). 폰트 교체 CLS: Slow4G+CPU4x 3회, 홈·prompts·news-week·login 모두 **CLS 0 / 0.0002**(login의 0.0002는 아이콘 span). cold·warm·woff2 차단 변형 간 CLS 차이 없음. 유일한 큰 CLS(first-chat 0.14)는 폰트 차단 변형에서도 동일 → 폰트 교체 아님. 폰트가 영향 주는 것은 LCP: 같은 조건에서 `/news/2026-12-1w` cold LCP 2.3~2.4s vs 폰트 차단 1.9~2.0s(약 +0.4s, 추가 서브셋 2개+170KB), 홈은 1.34~1.47s vs 1.07~1.22s. |

## 3. 숫자 요약 (라우트 × 지표)

### Lighthouse 모바일(기본 프리셋, 중앙값)

| 라우트 | n | 점수(개별) | LCP s | TBT ms | CLS | FCP s | SI s | 전송 KB | 요청 | JS 전송/해제 KB | 이미지 KB | 폰트 요청/KB |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| / | 3 | 90 (87/90/90) | 3.61 | 13 | 0.000 | 1.06 | 1.06 | 673 | 42 | 319/1022 | 77 | 1/166 |
| /courses/beginner | 3 | 87 (87/91/87) | 4.06 | 24 | 0.000 | 1.06 | 1.06 | 577 | 28 | 314/1007 | 4 | 1/166 |
| /courses/beginner/first-chat | 3 | 81 (81/84/81) | 4.21 | 20 | 0.140 | 1.21 | 1.21 | 555 | 22 | 284/930 | 0 | 1/166 |
| /guides/basics/prompt-basics | 3 | 90 (90/90/86) | 3.61 | 13 | 0.000 | 1.06 | 1.06 | 569 | 28 | 309/992 | 6 | 1/166 |
| /prompts | 3 | 90 (90/90/90) | 3.61 | 10 | 0.000 | 1.06 | 1.06 | 573 | 28 | 316/1012 | 0 | 1/166 |
| /prompts/apology-email | 3 | 90 (87/90/90) | 3.61 | 10 | 0.000 | 1.06 | 1.06 | 549 | 25 | 302/976 | 0 | 1/166 |
| /skills | 3 | 89 (89/89/86) | 3.76 | 11 | 0.000 | 1.21 | 1.21 | 549 | 20 | 287/944 | 0 | 1/166 |
| /mcp | 3 | 87 (87/90/87) | 4.06 | 19 | 0.000 | 1.06 | 1.06 | 540 | 20 | 287/944 | 0 | 1/166 |
| /news | 3 | 88 (92/88/88) | 3.90 | 16 | 0.000 | 1.06 | 1.06 | 497 | 18 | 255/854 | 0 | 2/193 |
| /news/2026-12-1w | 3 | 84 (83/84/84) | 4.58 | 21 | 0.000 | 1.06 | 1.06 | 599 | 28 | 275/904 | 41 | 3/219 |
| /news/2026-12-1w/1 | 3 | 86 (86/86/86) | 4.20 | 18 | 0.000 | 1.21 | 1.21 | 543 | 25 | 276/906 | 8 | 2/193 |
| /board | 3 | 90 (91/90/90) | 3.60 | 17 | 0.000 | 1.05 | 1.06 | 488 | 20 | 267/883 | 0 | 1/166 |
| /login | 3 | 89 (89/89/92) | 3.76 | 12 | 0.000 | 0.91 | 0.91 | 536 | 29 | 296/958 | 0 | 1/166 |
| /search | 3 | 88 (88/88/88) | 3.91 | 14 | 0.000 | 0.91 | 0.91 | 569 | 19 | 277/910 | 0 | 1/166 |

### Lighthouse 데스크톱(1회)

| 라우트 | n | 점수(개별) | LCP s | TBT ms | CLS | FCP s | SI s | 전송 KB | 요청 | JS 전송/해제 KB | 이미지 KB | 폰트 요청/KB |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| / | 1 | 100 (100) | 0.81 | 0 | 0.000 | 0.29 | 0.29 | 807 | 73 | 396/1216 | 72 | 1/166 |
| /courses/beginner | 1 | 100 (100) | 0.77 | 0 | 0.000 | 0.29 | 0.29 | 692 | 54 | 382/1179 | 4 | 1/166 |
| /courses/beginner/first-chat | 1 | 99 (99) | 0.85 | 0 | 0.033 | 0.29 | 0.29 | 714 | 54 | 375/1162 | 0 | 1/166 |
| /guides/basics/prompt-basics | 1 | 100 (100) | 0.81 | 0 | 0.000 | 0.29 | 0.29 | 706 | 55 | 387/1193 | 7 | 1/166 |
| /prompts | 1 | 100 (100) | 0.81 | 0 | 0.000 | 0.29 | 0.29 | 605 | 39 | 331/1050 | 0 | 1/166 |
| /prompts/apology-email | 1 | 100 (100) | 0.81 | 0 | 0.000 | 0.29 | 0.29 | 650 | 45 | 364/1133 | 0 | 1/166 |
| /skills | 1 | 100 (100) | 0.77 | 0 | 0.000 | 0.29 | 0.29 | 675 | 47 | 351/1101 | 0 | 1/166 |
| /mcp | 1 | 100 (100) | 0.77 | 0 | 0.000 | 0.29 | 0.29 | 666 | 47 | 351/1101 | 0 | 1/166 |
| /news | 1 | 100 (100) | 0.76 | 0 | 0.000 | 0.29 | 0.29 | 651 | 44 | 351/1101 | 0 | 2/193 |
| /news/2026-12-1w | 1 | 99 (99) | 0.89 | 0 | 0.000 | 0.41 | 0.41 | 752 | 58 | 358/1117 | 56 | 3/219 |
| /news/2026-12-1w/1 | 1 | 100 (100) | 0.80 | 0 | 0.000 | 0.33 | 0.33 | 666 | 46 | 352/1103 | 8 | 2/193 |
| /board | 1 | 100 (100) | 0.73 | 0 | 0.000 | 0.29 | 0.29 | 634 | 49 | 345/1082 | 0 | 1/166 |
| /login | 1 | 100 (100) | 0.65 | 0 | 0.000 | 0.25 | 0.25 | 612 | 48 | 333/1051 | 0 | 1/166 |
| /search | 1 | 100 (100) | 0.77 | 0 | 0.000 | 0.25 | 0.25 | 703 | 45 | 355/1108 | 0 | 1/166 |

### 모바일 대표 실행(중앙 점수에 가장 가까운 실행)의 감사 상세

**/**
- LCP 요소: `div.mx-auto > div.relative > div.relative > img.object-cover` (<img alt="" fetchpriority="high" loading="eager" decoding="async" data-nimg="fill" class="object-cover object-)
- unused-javascript(총 절감 106 KB): 3164d5rbkcluy.js 55/67KB, 1b5gwc6fkl7jc.js 29/70KB, 0zmtwr0dbek2v.js 23/30KB
- uses-responsive-images: 통과/없음
- modern-image-formats: 통과/없음
- font-display: 통과/없음
- layout-shifts: 없음
- third-party: 없음
- render-blocking: 0mun8kf0ebnxt.css 303ms/32KB
- bootup 상위:  script 13ms, 1b5gwc6fkl7jc.js script 192ms, Unattributable script 5ms

**/courses/beginner**
- LCP 요소: `div.mx-auto > div.grid > div.relative > img.object-cover` (<img alt="" loading="eager" decoding="async" data-nimg="fill" class="object-cover object-right-bottom" style=")
- unused-javascript(총 절감 107 KB): 3164d5rbkcluy.js 55/67KB, 1b5gwc6fkl7jc.js 29/70KB, 0zmtwr0dbek2v.js 23/30KB
- uses-responsive-images: 통과/없음
- modern-image-formats: 통과/없음
- font-display: 통과/없음
- layout-shifts: 없음
- third-party: 없음
- render-blocking: 0mun8kf0ebnxt.css 303ms/32KB
- bootup 상위: beginner script 8ms, Unattributable script 6ms, 1b5gwc6fkl7jc.js script 187ms

**/courses/beginner/first-chat**
- LCP 요소: `article.min-w-0 > div.max-w-[760px] > header.flex > p.max-w-[640px]` (<p class="max-w-[640px] text-body-lg text-text-primary">)
- unused-javascript(총 절감 104 KB): 3164d5rbkcluy.js 55/67KB, 1b5gwc6fkl7jc.js 27/70KB, 0zmtwr0dbek2v.js 23/30KB
- uses-responsive-images: 통과/없음
- modern-image-formats: 통과/없음
- font-display: 통과/없음
- layout-shifts: div.mx-auto > article.min-w-0 > div.max-w-[760px] > header.flex 0.140
- third-party: 없음
- render-blocking: 0mun8kf0ebnxt.css 303ms/32KB
- bootup 상위: 1b5gwc6fkl7jc.js script 221ms, first-chat script 10ms, Unattributable script 5ms

**/guides/basics/prompt-basics**
- LCP 요소: `div#top > article#guide-article > div.relative > img.object-contain` (<img alt="" fetchpriority="high" loading="eager" decoding="async" data-nimg="fill" class="object-contain p-4" )
- unused-javascript(총 절감 105 KB): 3164d5rbkcluy.js 55/67KB, 1b5gwc6fkl7jc.js 28/70KB, 0zmtwr0dbek2v.js 23/30KB
- uses-responsive-images: 통과/없음
- modern-image-formats: 통과/없음
- font-display: 통과/없음
- layout-shifts: 없음
- third-party: 없음
- render-blocking: 0mun8kf0ebnxt.css 303ms/32KB
- bootup 상위: prompt-basics script 8ms, 1b5gwc6fkl7jc.js script 191ms, Unattributable script 5ms

**/prompts**
- LCP 요소: `div.pb-12 > div.mx-auto > header.max-w-[700px] > h1.mt-3` (<h1 class="mt-3 text-h1 font-bold text-text-primary">)
- unused-javascript(총 절감 105 KB): 3164d5rbkcluy.js 55/67KB, 1b5gwc6fkl7jc.js 28/70KB, 0zmtwr0dbek2v.js 23/30KB
- uses-responsive-images: 통과/없음
- modern-image-formats: 통과/없음
- font-display: 통과/없음
- layout-shifts: 없음
- third-party: 없음
- render-blocking: 0mun8kf0ebnxt.css 303ms/32KB
- bootup 상위: prompts script 10ms, 1b5gwc6fkl7jc.js script 197ms, Unattributable script 5ms

**/prompts/apology-email**
- LCP 요소: `div.flex > header.flex > div > p.text-body` (<p class="text-body text-text-secondary">)
- unused-javascript(총 절감 105 KB): 3164d5rbkcluy.js 55/67KB, 1b5gwc6fkl7jc.js 28/70KB, 0zmtwr0dbek2v.js 23/30KB
- uses-responsive-images: 통과/없음
- modern-image-formats: 통과/없음
- font-display: 통과/없음
- layout-shifts: 없음
- third-party: 없음
- render-blocking: 0mun8kf0ebnxt.css 303ms/32KB
- bootup 상위: 1b5gwc6fkl7jc.js script 173ms, apology-email script 10ms, Unattributable script 4ms

**/skills**
- LCP 요소: `div.pt-8 > div.mx-auto > div.mt-4 > p.mt-3` (<p class="mt-3 whitespace-pre-line text-body text-text-secondary">)
- unused-javascript(총 절감 106 KB): 3164d5rbkcluy.js 55/67KB, 1b5gwc6fkl7jc.js 29/70KB, 0zmtwr0dbek2v.js 23/30KB
- uses-responsive-images: 통과/없음
- modern-image-formats: 통과/없음
- font-display: 통과/없음
- layout-shifts: 없음
- third-party: 없음
- render-blocking: 0mun8kf0ebnxt.css 303ms/32KB
- bootup 상위: skills script 10ms, Unattributable script 3ms, 1b5gwc6fkl7jc.js script 186ms

**/mcp**
- LCP 요소: `div.pt-8 > div.mx-auto > div.mt-4 > p.mt-3` (<p class="mt-3 whitespace-pre-line text-body text-text-secondary">)
- unused-javascript(총 절감 106 KB): 3164d5rbkcluy.js 55/67KB, 1b5gwc6fkl7jc.js 29/70KB, 0zmtwr0dbek2v.js 23/30KB
- uses-responsive-images: 통과/없음
- modern-image-formats: 통과/없음
- font-display: 통과/없음
- layout-shifts: 없음
- third-party: 없음
- render-blocking: 0mun8kf0ebnxt.css 303ms/32KB
- bootup 상위: mcp script 10ms, Unattributable script 3ms, 1b5gwc6fkl7jc.js script 185ms

**/news**
- LCP 요소: `body.flex > main#main > section.mx-auto > p.mt-4` (<p class="mt-4 max-w-[680px] text-body-sm text-text-secondary md:text-body">)
- unused-javascript(총 절감 130 KB): 3164d5rbkcluy.js 55/67KB, 1b5gwc6fkl7jc.js 30/70KB, 3s4s0rp-p07a5.js 23/47KB, 0zmtwr0dbek2v.js 23/30KB
- uses-responsive-images: 통과/없음
- modern-image-formats: 통과/없음
- font-display: 통과/없음
- layout-shifts: 없음
- third-party: 없음
- render-blocking: 0mun8kf0ebnxt.css 303ms/32KB
- bootup 상위: news script 7ms, 1b5gwc6fkl7jc.js script 160ms, Unattributable script 2ms

**/news/2026-12-1w**
- LCP 요소: `div.grid > article.group/card > div.relative > img.absolute` (<img alt="" loading="lazy" width="1300" height="733" decoding="async" data-nimg="1" class="absolute inset-0 si)
- unused-javascript(총 절감 84 KB): 3164d5rbkcluy.js 55/67KB, 1b5gwc6fkl7jc.js 29/70KB
- uses-responsive-images: 통과/없음
- modern-image-formats: 통과/없음
- font-display: 통과/없음
- layout-shifts: 없음
- third-party: 없음
- render-blocking: 0mun8kf0ebnxt.css 303ms/32KB
- bootup 상위: 2026-12-1w script 10ms, Unattributable script 3ms, 1b5gwc6fkl7jc.js script 189ms

**/news/2026-12-1w/1**
- LCP 요소: `div.mx-auto > div.mt-6 > div.relative > img.absolute` (<img alt="" fetchpriority="high" loading="eager" width="1300" height="733" decoding="async" data-nimg="1" clas)
- unused-javascript(총 절감 107 KB): 3164d5rbkcluy.js 55/67KB, 1b5gwc6fkl7jc.js 29/70KB, 0zmtwr0dbek2v.js 23/30KB
- uses-responsive-images: 통과/없음
- modern-image-formats: 통과/없음
- font-display: 통과/없음
- layout-shifts: 없음
- third-party: 없음
- render-blocking: 0mun8kf0ebnxt.css 302ms/32KB
- bootup 상위: 1 script 7ms, 1b5gwc6fkl7jc.js script 169ms, Unattributable script 5ms

**/board**
- LCP 요소: `section.rounded-xl > ul.mt-2.5 > li.flex > span` (<span>)
- unused-javascript(총 절감 105 KB): 3164d5rbkcluy.js 55/67KB, 1b5gwc6fkl7jc.js 29/70KB, 0zmtwr0dbek2v.js 20/30KB
- uses-responsive-images: 통과/없음
- modern-image-formats: 통과/없음
- font-display: 통과/없음
- layout-shifts: 없음
- third-party: 없음
- render-blocking: 없음
- bootup 상위: 1b5gwc6fkl7jc.js script 178ms, Unattributable script 3ms, board script 7ms

**/login**
- LCP 요소: `main#main > div.mx-auto > div.mx-auto > h1.mb-6` (<h1 class="mb-6 text-h1 font-bold text-text-primary">)
- unused-javascript(총 절감 105 KB): 3164d5rbkcluy.js 55/67KB, 1b5gwc6fkl7jc.js 28/70KB, 0zmtwr0dbek2v.js 23/30KB
- uses-responsive-images: 통과/없음
- modern-image-formats: 통과/없음
- font-display: 통과/없음
- layout-shifts: div.mx-auto > div.flex > button.inline-flex > span.inline-flex 0.000
- third-party: supabase.co 1KB/blk 0ms
- render-blocking: 0mun8kf0ebnxt.css 303ms/32KB
- bootup 상위: Unattributable script 5ms, login script 7ms, 1b5gwc6fkl7jc.js script 165ms

**/search**
- LCP 요소: `div.mt-4 > div.min-h-[max(28rem,calc(100svh-12rem))] > div.mt-6 > p.text-body` (<p class="text-body text-text-secondary">)
- unused-javascript(총 절감 127 KB): 3164d5rbkcluy.js 55/67KB, 1b5gwc6fkl7jc.js 26/70KB, 3s4s0rp-p07a5.js 23/47KB, 0zmtwr0dbek2v.js 23/30KB
- uses-responsive-images: 통과/없음
- modern-image-formats: 통과/없음
- font-display: 통과/없음
- layout-shifts: 없음
- third-party: 없음
- render-blocking: 0mun8kf0ebnxt.css 303ms/32KB
- bootup 상위: 1b5gwc6fkl7jc.js script 239ms, search script 9ms, Unattributable script 3ms

측정 환경(Lighthouse): v12.8.2, Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/158.0.0.0 Safari/537.36, benchmarkIndex 4982, 모바일 throttling=simulate(CPU x1, RTT 40ms, 10240Kbps)

### 라우트별 첫 로드 JS (HTML의 script src 합, 청크 파일을 로컬에서 압축해 계산)

| 라우트 | HTTP | script 수 | 해제 KB | gzip KB(서버 실제 전송≈) | brotli q5 KB(참고) |
|---|---|---|---|---|---|
| / | 200 | 11 | 979.5 | 291.6 | 276.0 |
| /courses/beginner | 200 | 11 | 983.6 | 293.5 | 278.0 |
| /courses/beginner/first-chat | 200 | 14 | 1039.8 | 313.9 | 297.4 |
| /guides/basics/prompt-basics | 200 | 13 | 1018.3 | 305.6 | 289.4 |
| /prompts | 200 | 13 | 1002.7 | 300.3 | 284.3 |
| /prompts/apology-email | 200 | 13 | 1015.0 | 305.3 | 289.1 |
| /skills | 200 | 12 | 1023.2 | 306.0 | 289.8 |
| /mcp | 200 | 12 | 1023.2 | 306.0 | 289.8 |
| /news | 200 | 12 | 963.9 | 286.5 | 271.0 |
| /news/2026-12-1w | 200 | 13 | 1013.2 | 304.1 | 287.5 |
| /news/2026-12-1w/1 | 200 | 11 | 964.9 | 286.8 | 271.4 |
| /board | 200 | 13 | 993.0 | 297.3 | 281.7 |
| /board/1 | 404 | 11 | 962.8 | 285.8 | 270.5 |
| /login | 200 | 12 | 973.1 | 290.2 | 274.6 |
| /search | 200 | 13 | 1020.4 | 307.8 | 291.5 |

### 모든 페이지가 로드하는 공통 청크 (10개, gzip 합 280.3 KB)

| 청크 | 해제 KB | gzip KB | 내용 단서 |
|---|---|---|---|
| 1xwkvn894gbnj.js | 28.9 | 7.6 | next/dist |
| 3s4s0rp-p07a5.js | 167.5 | 46.5 | Hydration, IntersectionObserver |
| 1b5gwc6fkl7jc.js | 223.1 | 70.1 | react-dom, Hydration |
| turbopack-27u243h3tbor7.js | 11.5 | 4.5 |  |
| 45bjbcstgvm67.js | 28.3 | 10.3 |  |
| 3164d5rbkcluy.js | 253.1 | 66.5 | **Supabase 클라이언트**; GoTrue, realtime, createBrowserClient, supabase.co, next/dist |
| 0zmtwr0dbek2v.js | 106.0 | 30.4 | zod |
| 24psdx2luvqji.js | 13.7 | 3.5 |  |
| 0cz1d0mv5g_q7.js | 110.0 | 38.6 |  |
| 3yle2_cktyxn1.js | 6.4 | 2.3 |  |

### 전체 청크 상위 15 (총 47개)

| 청크 | 해제 KB | gzip KB | 공통? | 내용 단서 |
|---|---|---|---|---|
| 1b5gwc6fkl7jc.js | 223.1 | 70.1 | 공통 | react-dom, Hydration |
| 3164d5rbkcluy.js | 253.1 | 66.5 | 공통 | **Supabase**; GoTrue, realtime, createBrowserClient, supabase.co, next/dist |
| 3s4s0rp-p07a5.js | 167.5 | 46.5 | 공통 | Hydration, IntersectionObserver |
| 0cz1d0mv5g_q7.js | 110.0 | 38.6 | 공통 |  |
| 0zmtwr0dbek2v.js | 106.0 | 30.4 | 공통 | zod |
| 09v1tyd9-dc68.js | 64.5 | 21.8 | - | IntersectionObserver |
| 1ek36knil0r4-.js | 60.4 | 20.2 | - |  |
| 0bemzp3_p1yrs.js | 48.6 | 17.1 | - |  |
| 1hltgh7qtj_qy.js | 42.4 | 15.4 | - | IntersectionObserver |
| 2sjrmc7h5cpc8.js | 39.8 | 14.9 | - |  |
| 32ixog2i7f12l.js | 39.5 | 14.2 | - |  |
| 3zznjov6bvfls.js | 35.2 | 13.2 | - |  |
| 3vgd5s-4_feqq.js | 34.0 | 12.9 | - |  |
| 3cdpsl6u9di7f.js | 34.4 | 12.4 | - |  |
| 2ioh_8lzsaieu.js | 30.8 | 12.3 | - |  |

### 응답 헤더 (curl, Accept-Encoding: br,gzip, 로컬 `next start`, TTFB=워밍 후 5회 중앙값)

| 경로 | 상태 | TTFB ms | 전송/원본 B | Content-Encoding | Cache-Control | x-nextjs-prerender / postponed | X-Robots-Tag | robots 메타 |
|---|---|---|---|---|---|---|---|---|
| / | 200 | 3.5 | 30890/184136 | gzip | s-maxage=31536000 | 1 / - | - | index, follow |
| /courses/beginner | 200 | 3.6 | 17597/103944 | gzip | s-maxage=31536000 | 1 / - | - | - |
| /courses/beginner/first-chat | 200 | 5.2 | 45494/254947 | gzip | s-maxage=31536000 | 1 / - | - | - |
| /guides/basics/prompt-basics | 200 | 3.5 | 28202/138057 | gzip | s-maxage=31536000 | 1 / - | - | index, follow |
| /prompts | 200 | 4.3 | 32221/383787 | gzip | s-maxage=31536000 | 1 / - | - | index, follow |
| /prompts/apology-email | 200 | 2.9 | 18706/81160 | gzip | s-maxage=31536000 | 1 / - | - | index, follow |
| /skills | 200 | 3.6 | 47923/363408 | gzip | s-maxage=31536000 | 1 / - | - | index, follow |
| /mcp | 200 | 3.6 | 38795/307344 | gzip | s-maxage=31536000 | 1 / - | - | index, follow |
| /news | 200 | 2.8 | 13535/66372 | gzip | s-maxage=31536000 | 1 / - | - | index, follow |
| /news/2026-12-1w | 200 | 2.8 | 22805/117774 | gzip | s-maxage=31536000 | 1 / - | - | index, follow |
| /news/2026-12-1w/1 | 200 | 2.9 | 15003/74465 | gzip | s-maxage=31536000 | 1 / - | - | index, follow |
| /board | 200 | 2.5 | 17638/79252 | gzip | private, no-cache, no-store, max-age=0, must-revalidate | 1 / 1 | - | index, follow |
| /board/1 | 404 | 26.1 | 8881/53507 | gzip | private, no-cache, no-store, max-age=0, must-revalidate | 1 / - | - | noindex |
| /login | 200 | 2.6 | 9320/49557 | gzip | s-maxage=31536000 | 1 / - | - | noindex, nofollow |
| /search | 200 | 2.2 | 9486/52492 | gzip | s-maxage=31536000 | 1 / - | - | noindex, follow |
| /robots.txt | 200 | 2.2 | 163/496 | gzip | public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800 | - / - | - | - |
| /sitemap.xml | 200 | 1.9 | 3247/42676 | gzip | public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800 | - / - | - | - |
| /llms.txt | 200 | 2.2 | 21288/62621 | gzip | public, max-age=3600, s-maxage=86400 | - / - | - | - |
| /search-index.json | 200 | 2 | 81969/319930 | gzip | public, max-age=300, s-maxage=31536000, stale-while-revalidate=86400 | - / - | noindex | - |
| /opengraph-image | 200 | 1.7 | 17805/17805 | (none) | public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800 | - / - | - | - |

보안 헤더(전 HTML 공통): HSTS=max-age=31536000, X-Content-Type-Options=nosniff, X-Frame-Options=SAMEORIGIN, Referrer-Policy=strict-origin-when-cross-origin, Permissions-Policy=camera=(), microphone=(), geolocation=(), CSP=없음

### 브라우저 요청 수집 (Playwright + 시스템 Chrome, 모바일 412x823 DPR1.75, 스로틀링 없음, 캐시 비운 첫 방문)

| 라우트 | 로드 중 요청 | 로드 전송 KB | 스크롤 후 추가 요청 | 추가 KB | 폰트 요청 | 이미지 요청 | 외부 도메인 | 중복 URL | CLS(로드/스크롤후) | LCP(ms,요소) |
|---|---|---|---|---|---|---|---|---|---|---|
| / | 33 | 654 | 34 | 143 | 1 | 12 | 0 | 0 | 0/0 | 368, img |
| /courses/beginner/first-chat | 20 | 553 | 25 | 131 | 1 | 0 | 0 | 0 | 0/0 | 104, p |
| /prompts | 26 | 571 | 15 | 57 | 1 | 0 | 0 | 0 | 0/0 | 156, h1 |
| /news | 16 | 495 | 27 | 155 | 2 | 0 | 0 | 0 | 0/0 | 276, p |
| /news/2026-12-1w | 24 | 576 | 31 | 182 | 3 | 9 | 0 | 0 | 0/0 | 168, img |
| /news/2026-12-1w/1 | 23 | 542 | 23 | 125 | 2 | 1 | 0 | 0 | 0/0 | 108, img |
| /board | 18 | 487 | 23 | 128 | 1 | 0 | 0 | 0 | 0/0 | 428, span |
| /login | 27 | 534 | 18 | 76 | 1 | 0 | 2 | 1 | 0/0 | 80, h1 |

### 폰트 교체 layout shift 실험 (Slow 4G 1.6Mbps/150ms + CPU 4x, 3회; cold=캐시 비움 / warm=폰트 캐시됨 / blocked=woff2 차단=교체 없음)

| 경로 | 변형 | CLS(3회) | LCP ms(3회) | 폰트 로딩 완료 ms |
|---|---|---|---|---|
| / | cold | 0.000/0.000/0.000 | 1468/1416/1336 | 3183/3170/3154 |
| / | warm | 0.000/0.000/0.000 | 264/256/256 | 387/377/374 |
| / | blocked | 0.000/0.000/0.000 | 1116/1068/1220 | 1180/1139/1330 |
| /courses/beginner/first-chat | cold | 0.140/0.140/0.140 | 1440/1400/1364 | 2936/2920/2915 |
| /courses/beginner/first-chat | warm | 0.000/0.000/0.000 | 248/252/244 | -/342/348 |
| /courses/beginner/first-chat | blocked | 0.140/0.140/0.140 | 1296/1336/1348 | 1338/1372/1392 |
| /news/2026-12-1w | cold | 0.000/0.000/0.000 | 2392/2320/2312 | 3478/3458/3441 |
| /news/2026-12-1w | warm | 0.000/0.000/0.000 | 268/280/272 | 388/385/359 |
| /news/2026-12-1w | blocked | 0.000/0.000/0.000 | 1928/1956/1924 | 1492/1642/1574 |
| /login | cold | 0.000/0.000/0.000 | 1364/1412/1368 | 2732/2723/2790 |
| /login | warm | 0.000/0.000/0.000 | 240/236/232 | 315/310/310 |
| /login | blocked | 0.000/0.000/0.000 | 1312/1364/1360 | 1345/-/- |
| /prompts | cold | 0.000/0.000/0.000 | 1688/1560/1588 | 2939/2884/2961 |
| /prompts | warm | 0.000/0.000/0.000 | 288/284/272 | 438/-/443 |
| /prompts | blocked | 0.000/0.000/0.000 | 1256/1236/1236 | 1534/1528/1470 |

## 4. 네트워크 관찰
- 이미지: 홈은 `next/image`가 `guide-character.webp` 27.9KB 원본을 avif 9.9KB(w=640)로, 사진 3장(56~68KB webp)을 avif 14~16KB(w=750)로 전송. 홈 LCP 이미지는 `fetchpriority=high`+eager. `/courses/beginner`의 LCP 이미지는 eager지만 `fetchpriority` 없음(LH `lcp-discovery`: priorityHinted=false). `question-bubble.webp`(w=96)는 `<img>` 2개가 같은 URL(요청은 브라우저가 중복 병합).
- 폰트: 사이트 서브셋 1개 preload(`Link` 헤더 + `<link rel=preload as=font>`), `font-display: swap`. LH `font-display` 감사는 모든 라우트 통과.
- RSC 프리페치(Fetch): 홈 로드 중 6건(약 43KB, `/courses/beginner/choose-tool-signup` 23KB 포함), 스크롤하면 뷰포트 안 링크를 더 받아 홈 총 28건 108KB, 게시판 18건 63KB. 전부 priority Low. "불필요"인지는 판정하지 않음(Link prefetch 동작).
- `/login`: 로드 시 `supabase.co/auth/v1/settings` 3회(Fetch 2 + Other 1, 같은 URL 중복). 로그인 폼이 소셜 로그인 설정을 확인하는 호출로 추정(코드 미확인).
- 서드파티: GA 미로드(ID 비어 있음), 그 외 외부 스크립트 0.
- 재방문(reload) 수치는 Playwright 캐시 동작 영향으로 `fromDiskCache`가 1건뿐이라 **캐시 증거로 쓰지 않음**. 대신 헤더로 확인: 정적 청크·폰트 `public, max-age=31536000, immutable`, `/images/*` `public, max-age=86400, stale-while-revalidate=604800`, 최적화 이미지 `public, max-age=86400, must-revalidate`.
- 정적/동적: `/news*`, `/courses*`, `/prompts*` 등은 `Cache-Control: s-maxage=31536000`(max-age 없음 → 브라우저는 매번 재검증) + `x-nextjs-prerender: 1`. `/board`는 `private, no-cache, no-store` + `x-nextjs-prerender: 1`, `x-nextjs-postponed: 1`(PPR: 정적 셸 + 요청 시점에 DB 읽기). `/board/1`(404)도 no-store, TTFB 26ms.
- 공통 JS 청크: react-dom 70KB(gz), Supabase 66.5KB, Next 하이드레이션 46.5KB, 이름 없는 110KB 해제 청크 38.6KB, **zod 문자열 포함 청크 30.4KB**(해제 106KB, 어느 클라이언트 코드가 가져오는지는 미확인). 공통 합 280KB gz.

## 5. 측정하지 못한 것 / 주의
- 게시판 상세: DB에 글이 없어 측정 불가(실제 모드). 시드 모드 비교는 환경 변수를 비워야 하며(NEXT_PUBLIC은 빌드에 인라인) 이번엔 하지 않음.
- Lighthouse 데스크톱은 1회뿐. INP·실사용(CrUX) 값 없음. 서버 부하 테스트·동시 요청 성능 없음.
- `next analyze`(= experimental-analyze)는 이 Next에 존재(`next analyze -o`로 파일 출력)하나 `.next`를 건드릴 수 있어 실행하지 않음. 청크 구성은 문자열 grep·압축 크기로 대신 확인했고, 청크 안 모듈 단위 분해는 못 함.
- brotli 열은 로컬에서 q5로 압축한 참고치. 서버는 gzip만 보냄(Accept-Encoding: br,gzip에도 `Content-Encoding: gzip`).
- 이미지 변환 지연은 Next 이미지 캐시가 데워진 뒤라 대부분 캐시 히트값. 캐시 미스 값은 아직 요청 안 된 w(384/1200)로만 측정.

## 6. 재현
`node measure/lh.mjs <복사본> after 3302 3` → `node measure/summarize.mjs <복사본> after` → `node measure/headers.mjs <복사본> after 3302` → `node measure/bundle.mjs <복사본> after 3302` → `node measure/network.mjs <복사본> after 3302` → `node measure/fontshift.mjs <복사본> after 3302 3` → `node measure/report.mjs <복사본> after` (라벨을 before로 바꿔 같은 순서). 서버 3302는 사전에 `npx next start -p 3302`로 띄워야 함. 원본 JSON: `audit-results/after/{lh/*.json, lh-summary.json, bundle.json, headers.json, network.json, fontshift.json}`.
