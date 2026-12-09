# 프롬핏 성능 측정 — before (audit-before: after와 동일, 단 ① 뉴스 상세 hero eager/high 제거 ② 콘텐츠 메모이제이션 제거)

측정 조건은 after-summary.md와 같다(Node 22.20, Chrome 158, Lighthouse 12.8.2 시뮬레이티드 스로틀, 포트 3302 `next start`, 서버 워밍 후, 같은 PC). 차이: **게시판은 `/board` LH 모바일 1회만**(데스크톱·curl·Playwright·폰트 실험에서 제외, 상세 생략). 나머지 라우트는 모바일 3회 중앙값 + 데스크톱 1회.

## after 대비 요약 (같은 스크립트·같은 조건)
- **의미 있는 차이는 거의 없다.** 번들·요청 수·전송 바이트는 사실상 동일: 라우트별 첫 로드 JS gzip 동일(news-week만 311,420→311,382B), 요청 수 동일(홈 데스크톱 73→71), HTML 원본 크기 동일(news-item-1만 74,465→73,521B로 after가 944B 큼 = hero eager/high 속성 분량으로 추정).
- **뉴스 상세 `/news/2026-12-1w/1`**: LH 모바일 LCP **after 4.20s / before 4.06s**, 점수 86 / 87(3회 모두 같은 값). 즉 hero eager/high 제거가 lab LCP를 악화시키지 않았고 오히려 근소하게 낮음(노이즈 범위). 다만 LCP 분해는 달라짐: before = 로드 지연 3.0s + 렌더 지연 0.5s, after = 로드 지연 0.08s + 렌더 지연 3.5s(합이 비슷한 이유는 시뮬레이션 하한이 약 4s로 보임). before의 LCP 이미지는 `loading="lazy"` 속성(LH 스니펫로 확인), after는 `fetchpriority="high" loading="eager"`. 스로틀 없는 실제 Chrome LCP는 108ms→120ms(차이 없음). **LH 시뮬레이션으로는 hero 우선순위의 이득이 드러나지 않는다**(실제 네트워크 스로틀 측정은 이 라우트에서 하지 않음).
- 모바일 LCP/점수가 after와 다른 라우트: prompts 3.61→4.05s(점수 90→87), prompt-apology-email 3.61→4.05(90→87), skills 3.76→4.21(89→86), 반대로 mcp 4.06→3.61(87→90), login 3.76→3.31(89→92), news 3.90→3.76. 이 라우트들은 서로 방향이 엇갈리고, 코드 변경(뉴스 상세·콘텐츠 메모이제이션)과 직접 관련 없는 페이지도 포함 → **측정 노이즈(LCP가 약 0.45s 단위로 뛰는 양자화 + 3회 중앙값)로 판단**. 메모이제이션 제거의 효과는 이 측정으로는 식별 불가.
- TBT: news-item-1 18→67ms(before 쪽 단발 변동 가능성, 3회 중앙값이라 일관 가능성도 있음), guide 13→28, home 13→24. 전부 낮은 절대값(<70ms).
- 서버 TTFB(curl 5회 중앙값)는 두 빌드 모두 2~5ms, 차이는 ±1ms 이내(프리렌더 정적 응답이라 콘텐츠 메모이제이션이 요청 시점에는 영향 없음 — 메모이제이션 영향은 **빌드/프리렌더 시간**에 있을 텐데 이번에 측정하지 않음).
- CLS/폰트: first-chat CLS 0.14 동일(폰트 무관 결과도 동일), 나머지 0. 폰트 실험 cold LCP는 양쪽 ±0.1s 안.
- Playwright 요청 수·KB 동일(홈 33req/654KB, news-item-1 23req 541 vs 542KB).

## 조건 동일성
- 서버 워밍: after와 동일하게 시작 직후 LH 연속 실행, curl은 5회 전 1회 워밍. 같은 포트·같은 스크립트·같은 순서.
- 다른 프로세스 부하: 확인 불가한 부분이 있음. 사용자의 3300 dev 서버(PID 43404)가 계속 떠 있었고 다른 세션이 코드를 수정 중일 수 있다고 안내받음. 측정 중 시스템 부하를 별도 기록하지 않았다(16스레드·61GB라 영향은 작을 것으로 보지만 **검증하지 않음**). Chrome 프로세스가 사용자 것과 함께 떠 있었음.
- 실행 시각이 after와 다르므로 LH 모바일의 라우트당 ±0.45s·±3점 변동은 노이즈로 취급해야 한다.

### Lighthouse 모바일(기본 프리셋, 중앙값)

| 라우트 | n | 점수(개별) | LCP s | TBT ms | CLS | FCP s | SI s | 전송 KB | 요청 | JS 전송/해제 KB | 이미지 KB | 폰트 요청/KB |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| / | 3 | 90 (87/91/90) | 3.61 | 24 | 0.000 | 1.06 | 1.06 | 673 | 42 | 319/1022 | 77 | 1/166 |
| /courses/beginner | 3 | 88 (87/88/88) | 3.98 | 15 | 0.000 | 1.05 | 1.05 | 577 | 28 | 314/1007 | 4 | 1/166 |
| /courses/beginner/first-chat | 3 | 81 (81/81/81) | 4.21 | 18 | 0.140 | 1.21 | 1.21 | 555 | 22 | 284/930 | 0 | 1/166 |
| /guides/basics/prompt-basics | 3 | 90 (86/90/90) | 3.61 | 28 | 0.000 | 1.06 | 1.06 | 569 | 28 | 309/992 | 6 | 1/166 |
| /prompts | 3 | 87 (90/87/87) | 4.05 | 14 | 0.000 | 1.05 | 1.05 | 573 | 28 | 316/1012 | 0 | 1/166 |
| /prompts/apology-email | 3 | 87 (87/87/90) | 4.05 | 18 | 0.000 | 1.05 | 1.05 | 549 | 25 | 302/976 | 0 | 1/166 |
| /skills | 3 | 86 (86/86/86) | 4.21 | 25 | 0.000 | 1.21 | 1.21 | 549 | 20 | 287/944 | 0 | 1/166 |
| /mcp | 3 | 90 (91/87/90) | 3.61 | 10 | 0.000 | 1.05 | 1.05 | 540 | 20 | 287/944 | 0 | 1/166 |
| /news | 3 | 89 (88/91/89) | 3.76 | 18 | 0.000 | 1.06 | 1.06 | 497 | 18 | 255/854 | 0 | 2/193 |
| /news/2026-12-1w | 3 | 84 (83/84/84) | 4.51 | 23 | 0.000 | 1.06 | 1.06 | 598 | 28 | 275/904 | 41 | 3/219 |
| /news/2026-12-1w/1 | 3 | 87 (87/87/87) | 4.06 | 67 | 0.000 | 1.21 | 1.21 | 543 | 25 | 276/906 | 8 | 2/193 |
| /board | 1 | 91 (91) | 3.46 | 10 | 0.000 | 1.06 | 1.13 | 488 | 20 | 267/883 | 0 | 1/166 |
| /login | 3 | 92 (92/89/92) | 3.31 | 21 | 0.000 | 0.91 | 0.91 | 536 | 29 | 296/958 | 0 | 1/166 |
| /search | 3 | 88 (88/88/88) | 3.91 | 19 | 0.000 | 0.91 | 0.91 | 569 | 19 | 277/910 | 0 | 1/166 |

### Lighthouse 데스크톱(1회)

| 라우트 | n | 점수(개별) | LCP s | TBT ms | CLS | FCP s | SI s | 전송 KB | 요청 | JS 전송/해제 KB | 이미지 KB | 폰트 요청/KB |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| / | 1 | 99 (99) | 0.87 | 0 | 0.000 | 0.29 | 0.29 | 805 | 71 | 396/1216 | 72 | 1/166 |
| /courses/beginner | 1 | 100 (100) | 0.76 | 0 | 0.000 | 0.28 | 0.28 | 692 | 54 | 382/1179 | 4 | 1/166 |
| /courses/beginner/first-chat | 1 | 99 (99) | 0.85 | 0 | 0.033 | 0.29 | 0.29 | 714 | 54 | 375/1162 | 0 | 1/166 |
| /guides/basics/prompt-basics | 1 | 100 (100) | 0.81 | 0 | 0.000 | 0.29 | 0.29 | 707 | 56 | 387/1193 | 7 | 1/166 |
| /prompts | 1 | 100 (100) | 0.80 | 0 | 0.000 | 0.28 | 0.28 | 605 | 39 | 331/1050 | 0 | 1/166 |
| /prompts/apology-email | 1 | 100 (100) | 0.82 | 0 | 0.000 | 0.30 | 0.30 | 650 | 45 | 364/1133 | 0 | 1/166 |
| /skills | 1 | 100 (100) | 0.80 | 0 | 0.000 | 0.28 | 0.28 | 675 | 47 | 351/1101 | 0 | 1/166 |
| /mcp | 1 | 100 (100) | 0.72 | 0 | 0.000 | 0.28 | 0.28 | 666 | 47 | 351/1101 | 0 | 1/166 |
| /news | 1 | 100 (100) | 0.76 | 0 | 0.000 | 0.29 | 0.29 | 651 | 44 | 351/1100 | 0 | 2/193 |
| /news/2026-12-1w | 1 | 99 (99) | 0.89 | 0 | 0.000 | 0.29 | 0.29 | 752 | 58 | 358/1117 | 56 | 3/219 |
| /news/2026-12-1w/1 | 1 | 100 (100) | 0.80 | 0 | 0.000 | 0.28 | 0.28 | 666 | 46 | 352/1103 | 8 | 2/193 |
| /login | 1 | 100 (100) | 0.64 | 0 | 0.000 | 0.24 | 0.24 | 612 | 48 | 333/1051 | 0 | 1/166 |
| /search | 1 | 100 (100) | 0.68 | 0 | 0.000 | 0.24 | 0.24 | 703 | 45 | 355/1108 | 0 | 1/166 |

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
- bootup 상위:  script 12ms, 1b5gwc6fkl7jc.js script 266ms, Unattributable script 6ms

**/courses/beginner**
- LCP 요소: `div.mx-auto > div.grid > div.relative > img.object-cover` (<img alt="" loading="eager" decoding="async" data-nimg="fill" class="object-cover object-right-bottom" style=")
- unused-javascript(총 절감 107 KB): 3164d5rbkcluy.js 55/67KB, 1b5gwc6fkl7jc.js 29/70KB, 0zmtwr0dbek2v.js 23/30KB
- uses-responsive-images: 통과/없음
- modern-image-formats: 통과/없음
- font-display: 통과/없음
- layout-shifts: 없음
- third-party: 없음
- render-blocking: 0mun8kf0ebnxt.css 302ms/32KB
- bootup 상위: beginner script 7ms, Unattributable script 4ms, 1b5gwc6fkl7jc.js script 170ms

**/courses/beginner/first-chat**
- LCP 요소: `article.min-w-0 > div.max-w-[760px] > header.flex > p.max-w-[640px]` (<p class="max-w-[640px] text-body-lg text-text-primary">)
- unused-javascript(총 절감 104 KB): 3164d5rbkcluy.js 55/67KB, 1b5gwc6fkl7jc.js 27/70KB, 0zmtwr0dbek2v.js 23/30KB
- uses-responsive-images: 통과/없음
- modern-image-formats: 통과/없음
- font-display: 통과/없음
- layout-shifts: div.mx-auto > article.min-w-0 > div.max-w-[760px] > header.flex 0.140
- third-party: 없음
- render-blocking: 0mun8kf0ebnxt.css 303ms/32KB
- bootup 상위: 1b5gwc6fkl7jc.js script 203ms, first-chat script 8ms, Unattributable script 3ms

**/guides/basics/prompt-basics**
- LCP 요소: `div#top > article#guide-article > div.relative > img.object-contain` (<img alt="" fetchpriority="high" loading="eager" decoding="async" data-nimg="fill" class="object-contain p-4" )
- unused-javascript(총 절감 105 KB): 3164d5rbkcluy.js 55/67KB, 1b5gwc6fkl7jc.js 28/70KB, 0zmtwr0dbek2v.js 23/30KB
- uses-responsive-images: 통과/없음
- modern-image-formats: 통과/없음
- font-display: 통과/없음
- layout-shifts: 없음
- third-party: 없음
- render-blocking: 0mun8kf0ebnxt.css 302ms/32KB
- bootup 상위: Unattributable script 5ms, prompt-basics script 7ms, 1b5gwc6fkl7jc.js script 182ms

**/prompts**
- LCP 요소: `div.pb-12 > div.mx-auto > header.max-w-[700px] > h1.mt-3` (<h1 class="mt-3 text-h1 font-bold text-text-primary">)
- unused-javascript(총 절감 105 KB): 3164d5rbkcluy.js 55/67KB, 1b5gwc6fkl7jc.js 28/70KB, 0zmtwr0dbek2v.js 23/30KB
- uses-responsive-images: 통과/없음
- modern-image-formats: 통과/없음
- font-display: 통과/없음
- layout-shifts: 없음
- third-party: 없음
- render-blocking: 0mun8kf0ebnxt.css 302ms/32KB
- bootup 상위: prompts script 10ms, Unattributable script 4ms, 1b5gwc6fkl7jc.js script 194ms

**/prompts/apology-email**
- LCP 요소: `div.flex > header.flex > div > p.text-body` (<p class="text-body text-text-secondary">)
- unused-javascript(총 절감 105 KB): 3164d5rbkcluy.js 55/67KB, 1b5gwc6fkl7jc.js 28/70KB, 0zmtwr0dbek2v.js 23/30KB
- uses-responsive-images: 통과/없음
- modern-image-formats: 통과/없음
- font-display: 통과/없음
- layout-shifts: 없음
- third-party: 없음
- render-blocking: 0mun8kf0ebnxt.css 303ms/32KB
- bootup 상위: apology-email script 8ms, Unattributable script 4ms, 1b5gwc6fkl7jc.js script 167ms

**/skills**
- LCP 요소: `div.pt-8 > div.mx-auto > div.mt-4 > p.mt-3` (<p class="mt-3 whitespace-pre-line text-body text-text-secondary">)
- unused-javascript(총 절감 106 KB): 3164d5rbkcluy.js 55/67KB, 1b5gwc6fkl7jc.js 29/70KB, 0zmtwr0dbek2v.js 23/30KB
- uses-responsive-images: 통과/없음
- modern-image-formats: 통과/없음
- font-display: 통과/없음
- layout-shifts: 없음
- third-party: 없음
- render-blocking: 0mun8kf0ebnxt.css 303ms/32KB
- bootup 상위: skills script 11ms, 1b5gwc6fkl7jc.js script 217ms, Unattributable script 4ms

**/mcp**
- LCP 요소: `div.pt-8 > div.mx-auto > div.mt-4 > p.mt-3` (<p class="mt-3 whitespace-pre-line text-body text-text-secondary">)
- unused-javascript(총 절감 106 KB): 3164d5rbkcluy.js 55/67KB, 1b5gwc6fkl7jc.js 29/70KB, 0zmtwr0dbek2v.js 23/30KB
- uses-responsive-images: 통과/없음
- modern-image-formats: 통과/없음
- font-display: 통과/없음
- layout-shifts: 없음
- third-party: 없음
- render-blocking: 0mun8kf0ebnxt.css 303ms/32KB
- bootup 상위: mcp script 9ms, Unattributable script 4ms, 1b5gwc6fkl7jc.js script 180ms

**/news**
- LCP 요소: `body.flex > main#main > section.mx-auto > p.mt-4` (<p class="mt-4 max-w-[680px] text-body-sm text-text-secondary md:text-body">)
- unused-javascript(총 절감 130 KB): 3164d5rbkcluy.js 55/67KB, 1b5gwc6fkl7jc.js 30/70KB, 3s4s0rp-p07a5.js 23/47KB, 0zmtwr0dbek2v.js 23/30KB
- uses-responsive-images: 통과/없음
- modern-image-formats: 통과/없음
- font-display: 통과/없음
- layout-shifts: 없음
- third-party: 없음
- render-blocking: 0mun8kf0ebnxt.css 303ms/32KB
- bootup 상위: news script 7ms, Unattributable script 3ms, 1b5gwc6fkl7jc.js script 157ms

**/news/2026-12-1w**
- LCP 요소: `div.grid > article.group/card > div.relative > img.absolute` (<img alt="" loading="lazy" width="1300" height="733" decoding="async" data-nimg="1" class="absolute inset-0 si)
- unused-javascript(총 절감 84 KB): 3164d5rbkcluy.js 55/67KB, 1b5gwc6fkl7jc.js 29/70KB
- uses-responsive-images: 통과/없음
- modern-image-formats: 통과/없음
- font-display: 통과/없음
- layout-shifts: 없음
- third-party: 없음
- render-blocking: 0mun8kf0ebnxt.css 304ms/32KB
- bootup 상위: 2026-12-1w script 12ms, 1b5gwc6fkl7jc.js script 275ms, Unattributable script 5ms

**/news/2026-12-1w/1**
- LCP 요소: `div.mx-auto > div.mt-6 > div.relative > img.absolute` (<img alt="" loading="lazy" width="1300" height="733" decoding="async" data-nimg="1" class="absolute inset-0 si)
- unused-javascript(총 절감 107 KB): 3164d5rbkcluy.js 55/67KB, 1b5gwc6fkl7jc.js 29/70KB, 0zmtwr0dbek2v.js 23/30KB
- uses-responsive-images: 통과/없음
- modern-image-formats: 통과/없음
- font-display: 통과/없음
- layout-shifts: 없음
- third-party: 없음
- render-blocking: 0mun8kf0ebnxt.css 303ms/32KB
- bootup 상위: 1 script 11ms, Unattributable script 5ms, 1b5gwc6fkl7jc.js script 185ms

**/board**
- LCP 요소: `section.rounded-xl > ul.mt-2.5 > li.flex > span` (<span>)
- unused-javascript(총 절감 105 KB): 3164d5rbkcluy.js 55/67KB, 1b5gwc6fkl7jc.js 29/70KB, 0zmtwr0dbek2v.js 20/30KB
- uses-responsive-images: 통과/없음
- modern-image-formats: 통과/없음
- font-display: 통과/없음
- layout-shifts: 없음
- third-party: 없음
- render-blocking: 없음
- bootup 상위: Unattributable script 4ms, 1b5gwc6fkl7jc.js script 178ms, board script 6ms

**/login**
- LCP 요소: `main#main > div.mx-auto > div.mx-auto > h1.mb-6` (<h1 class="mb-6 text-h1 font-bold text-text-primary">)
- unused-javascript(총 절감 105 KB): 3164d5rbkcluy.js 55/67KB, 1b5gwc6fkl7jc.js 28/70KB, 0zmtwr0dbek2v.js 23/30KB
- uses-responsive-images: 통과/없음
- modern-image-formats: 통과/없음
- font-display: 통과/없음
- layout-shifts: div.mx-auto > div.flex > button.inline-flex > span.inline-flex 0.000
- third-party: supabase.co 1KB/blk 0ms
- render-blocking: 0mun8kf0ebnxt.css 303ms/32KB
- bootup 상위: 1b5gwc6fkl7jc.js script 173ms, Unattributable script 5ms, login script 9ms

**/search**
- LCP 요소: `div.mt-4 > div.min-h-[max(28rem,calc(100svh-12rem))] > div.mt-6 > p.text-body` (<p class="text-body text-text-secondary">)
- unused-javascript(총 절감 127 KB): 3164d5rbkcluy.js 55/67KB, 1b5gwc6fkl7jc.js 26/70KB, 3s4s0rp-p07a5.js 23/47KB, 0zmtwr0dbek2v.js 23/30KB
- uses-responsive-images: 통과/없음
- modern-image-formats: 통과/없음
- font-display: 통과/없음
- layout-shifts: 없음
- third-party: 없음
- render-blocking: 0mun8kf0ebnxt.css 303ms/32KB
- bootup 상위: 1b5gwc6fkl7jc.js script 216ms, search script 9ms, Unattributable script 3ms

측정 환경(Lighthouse): v12.8.2, Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/158.0.0.0 Safari/537.36, benchmarkIndex 4421.5, 모바일 throttling=simulate(CPU x4, RTT 150ms, 1638.4Kbps)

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
| /news/2026-12-1w | 200 | 13 | 1013.2 | 304.1 | 287.4 |
| /news/2026-12-1w/1 | 200 | 11 | 964.9 | 286.8 | 271.4 |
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
| / | 200 | 3.9 | 30889/184136 | gzip | s-maxage=31536000 | 1 / - | - | index, follow |
| /courses/beginner | 200 | 2.9 | 17598/103944 | gzip | s-maxage=31536000 | 1 / - | - | - |
| /courses/beginner/first-chat | 200 | 3.8 | 45495/254947 | gzip | s-maxage=31536000 | 1 / - | - | - |
| /guides/basics/prompt-basics | 200 | 3.5 | 28202/138057 | gzip | s-maxage=31536000 | 1 / - | - | index, follow |
| /prompts | 200 | 4 | 32221/383787 | gzip | s-maxage=31536000 | 1 / - | - | index, follow |
| /prompts/apology-email | 200 | 2.6 | 18706/81160 | gzip | s-maxage=31536000 | 1 / - | - | index, follow |
| /skills | 200 | 4.2 | 47923/363408 | gzip | s-maxage=31536000 | 1 / - | - | index, follow |
| /mcp | 200 | 3.9 | 38796/307344 | gzip | s-maxage=31536000 | 1 / - | - | index, follow |
| /news | 200 | 2.4 | 13535/66372 | gzip | s-maxage=31536000 | 1 / - | - | index, follow |
| /news/2026-12-1w | 200 | 3 | 22805/117774 | gzip | s-maxage=31536000 | 1 / - | - | index, follow |
| /news/2026-12-1w/1 | 200 | 2.5 | 14943/73521 | gzip | s-maxage=31536000 | 1 / - | - | index, follow |
| /login | 200 | 2.3 | 9320/49557 | gzip | s-maxage=31536000 | 1 / - | - | noindex, nofollow |
| /search | 200 | 2.4 | 9487/52492 | gzip | s-maxage=31536000 | 1 / - | - | noindex, follow |
| /robots.txt | 200 | 1.9 | 163/496 | gzip | public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800 | - / - | - | - |
| /sitemap.xml | 200 | 2.1 | 3247/42676 | gzip | public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800 | - / - | - | - |
| /llms.txt | 200 | 1.9 | 21288/62621 | gzip | public, max-age=3600, s-maxage=86400 | - / - | - | - |
| /search-index.json | 200 | 2 | 81969/319930 | gzip | public, max-age=300, s-maxage=31536000, stale-while-revalidate=86400 | - / - | noindex | - |
| /opengraph-image | 200 | 1.8 | 17805/17805 | (none) | public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800 | - / - | - | - |

보안 헤더(전 HTML 공통): HSTS=max-age=31536000, X-Content-Type-Options=nosniff, X-Frame-Options=SAMEORIGIN, Referrer-Policy=strict-origin-when-cross-origin, Permissions-Policy=camera=(), microphone=(), geolocation=(), CSP=없음

### 브라우저 요청 수집 (Playwright + 시스템 Chrome, 모바일 412x823 DPR1.75, 스로틀링 없음, 캐시 비운 첫 방문)

| 라우트 | 로드 중 요청 | 로드 전송 KB | 스크롤 후 추가 요청 | 추가 KB | 폰트 요청 | 이미지 요청 | 외부 도메인 | 중복 URL | CLS(로드/스크롤후) | LCP(ms,요소) |
|---|---|---|---|---|---|---|---|---|---|---|
| / | 33 | 654 | 34 | 143 | 1 | 12 | 0 | 0 | 0/0 | 472, img |
| /courses/beginner/first-chat | 20 | 553 | 25 | 131 | 1 | 0 | 0 | 0 | 0/0 | 100, p |
| /prompts | 26 | 571 | 15 | 57 | 1 | 0 | 0 | 0 | 0/0 | 124, h1 |
| /news | 16 | 495 | 27 | 155 | 2 | 0 | 0 | 0 | 0/0 | 216, p |
| /news/2026-12-1w | 24 | 576 | 31 | 182 | 3 | 9 | 0 | 0 | 0/0 | 160, img |
| /news/2026-12-1w/1 | 23 | 541 | 23 | 125 | 2 | 1 | 0 | 0 | 0/0 | 120, img |
| /login | 27 | 534 | 18 | 75 | 1 | 0 | 2 | 1 | 0/0 | 104, h1 |

### 폰트 교체 layout shift 실험 (Slow 4G 1.6Mbps/150ms + CPU 4x, 3회; cold=캐시 비움 / warm=폰트 캐시됨 / blocked=woff2 차단=교체 없음)

| 경로 | 변형 | CLS(3회) | LCP ms(3회) | 폰트 로딩 완료 ms |
|---|---|---|---|---|
| / | cold | 0.000/0.000/0.000 | 1384/1412/1348 | 3143/3166/3150 |
| / | warm | 0.000/0.000/0.000 | 252/256/256 | 361/353/349 |
| / | blocked | 0.000/0.000/0.000 | 1128/1100/1164 | 1197/1174/1236 |
| /courses/beginner/first-chat | cold | 0.140/0.140/0.140 | 1344/1408/1412 | 2854/2910/2876 |
| /courses/beginner/first-chat | warm | 0.000/0.000/0.000 | 256/256/244 | -/363/330 |
| /courses/beginner/first-chat | blocked | 0.140/0.140/0.140 | 1340/1308/1324 | 1379/1350/1367 |
| /news/2026-12-1w | cold | 0.000/0.000/0.000 | 2364/2348/2320 | 3465/3468/3477 |
| /news/2026-12-1w | warm | 0.000/0.000/0.000 | 264/264/268 | 356/357/338 |
| /news/2026-12-1w | blocked | 0.000/0.000/0.000 | 1904/1836/1904 | 1512/1460/1476 |
| /login | cold | 0.000/0.000/0.000 | 1396/1368/1412 | 2770/2731/2721 |
| /login | warm | 0.000/0.000/0.000 | 240/232/228 | 307/306/298 |
| /login | blocked | 0.000/0.000/0.000 | 1364/1348/1340 | 1406/1380/- |
| /prompts | cold | 0.000/0.000/0.000 | 1576/1524/1476 | 2931/2952/2918 |
| /prompts | warm | 0.000/0.000/0.000 | 280/280/272 | 439/410/408 |
| /prompts | blocked | 0.000/0.000/0.000 | 1244/1236/1232 | 1513/1472/1658 |
