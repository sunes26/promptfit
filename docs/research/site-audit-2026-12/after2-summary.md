# 프롬핏 성능 측정 — after2 (audit-copy 재빌드: AuthStatus supabase 지연 로드, env.ts zod 제거, 뉴스 주차 첫 카드 eager/high, 폰트 서브셋 재생성, /board noindex)

조건은 after와 동일(같은 PC·Chrome 158·LH 12.8.2 시뮬레이티드·포트 3302 `next start`, 모바일 3회 중앙값 + 데스크톱 1회). `/board`는 LH 모바일 1회만, 상세 생략. 서버는 시작 직후 연속 실행, 다른 프로세스 부하는 별도 기록하지 않음(3300 dev 서버는 계속 떠 있었음). 3302는 종료, 3300 그대로.

## (a) 공통 청크의 supabase·zod, 첫 로드 JS
- **supabase 클라이언트는 공통 청크에서 사라졌다.** 공통 청크 10개(280KB gz) → 9개(184KB gz). 이전 공통 `3164d5rbkcluy.js`(gz 66.5KiB)는 없고, 같은 내용의 청크 `2rlihwsktfrst.js`(해제 253KiB / gz 66.1KiB)가 공통이 아님.
- 공통에 남은 `0wwtm-mfrvqpq.js`(gz 약 11KB)는 `supabase.co` 문자열이 1개 잡히는데, 코드상 supabase 클라이언트가 아니라 **AuthStatus 지연 로더 + 빌드에 인라인된 공개 환경변수(URL)** 이다(`@supabase`·GoTrue·createBrowserClient·WebSocket 0건). (확인 중 grep 출력에 NEXT_PUBLIC 공개 키 일부가 로그에 찍혔다. 퍼블리시 가능 키라 번들에 원래 공개이지만 기록 지침상 알림.)
- **zod는 공통에서 사라졌다.** zod가 든 청크 `0a1rxg5g-vin5.js`(해제 106KB)는 이제 **`/news/2026-12-1w` 한 라우트만** 로드(그래서 그 라우트는 gz -65.7KB만 감소).
- 로그인 안 한 방문자(쿠키 없음)의 supabase 청크 로드(Playwright, 응답 JS를 청크 내용으로 판별): `/`, `/news/2026-12-1w` → **로드 안 함**. **`/login`, `/signup` → 로드함**(둘 다 로드 시 `GET supabase.co/auth/v1/settings` 시도, 브라우저에서 abort하고 기록만). 다른 라우트는 번들 분석에서도 공통 가벼운 청크(11KB)만.

| 라우트 | 첫 로드 JS gz KB after→after2 | 차이 | script 수 |
|---|---|---|---|
| / | 291.6→195.3 | -96.2 | 11→10 |
| /courses/beginner | 293.5→197.3 | -96.2 | 11→10 |
| /courses/beginner/first-chat | 313.9→218.1 | -95.8 | 14→13 |
| /guides/basics/prompt-basics | 305.6→209.4 | -96.2 | 13→12 |
| /prompts | 300.3→204.0 | -96.2 | 13→12 |
| /prompts/apology-email | 305.3→209.0 | -96.2 | 13→12 |
| /skills, /mcp | 306.0→209.8 | -96.2 | 12→11 |
| /news | 286.5→190.2 | -96.2 | 12→11 |
| /news/2026-12-1w | 304.1→238.4 | -65.7 | 13→13 |
| /news/2026-12-1w/1 | 286.8→190.6 | -96.2 | 11→10 |
| /login | 290.2→260.1 | -30.1 | 12→12 |
| /search | 307.8→211.6 | -96.2 | 13→12 |
(-96KB = supabase 66KB + zod 30KB. `/board`는 LH 1회만: JS 전송 267→201KB. `/news/2026-12-1w`: zod가 아직 페이지 청크에 있음. `/login`은 supabase를 여전히 받으므로 이득이 작음.)

## (b) /news/2026-12-1w, P-04
- LCP 요소: 첫 뉴스 카드 `img`가 **`fetchpriority="high" loading="eager"`**. `lcp-lazy-loaded` **실패(0) → 통과(1)**, `lcp-discovery`: priorityHinted=true, eagerlyLoaded=true.
- LCP 분해(LH, 시뮬레이션): 로드 지연 **3,459→929ms**, 렌더 지연 428→2,262ms; LCP 4.58→**3.76s**, 점수 84→**89**. 스로틀 실측(Slow4G+CPU x4, cold): LCP 2.32~2.39s → **1.36~1.38s**(폰트 차단 변형 1.30~1.42s와 같음).
- **P-04**: 폰트 요청이 `/news` 2→1, `/news/2026-12-1w` 3→1, `/news/2026-12-1w/1` 2→1. 동적 서브셋 추가 요청 사라짐(전 라우트 폰트 1개). 대신 서브셋 파일이 커져서 모든 라우트 폰트 전송이 **166→177KB(+약 11KB)**.

## (c) first-chat CLS
**0.140 그대로**(LH 모바일 3회, 폰트 실험 cold 3회 모두 0.14, 데스크톱도 동일 계열). 원인(`SafetyGateBanner`·`PrerequisiteNote`의 하이드레이션 후 삽입)은 이번 변경 범위 밖.

## (d) 쿠키 모의 테스트 (가짜 `sb-test-auth-token=fake`, Playwright)
| 경로 | 쿠키 없음 | 쿠키 있음 |
|---|---|---|
| / | supabase 청크 없음 | **`2rlihwsktfrst.js` 지연 로드됨** |
| /news/2026-12-1w | 없음 | **지연 로드됨** |
| /login, /signup | 로드됨(+ settings 요청) | 로드됨(+ settings 요청) |
- 가짜 쿠키로 `/`·`/news/2026-12-1w`에서 **supabase.co로의 요청 시도는 0건**(getUser가 가짜 세션을 파싱 못 해 요청 없이 끝난 것으로 보임; 모든 `supabase.co` 요청은 브라우저에서 abort하도록 걸어 두었고 기록은 /login·/signup의 `auth/v1/settings` GET 1건씩뿐). 실제 로그인·인증 요청은 하지 않음. 쿠키 정규식은 `sb-*-auth-token`(.N 조각 허용)이라 이름이 `sb-test-auth-token`이면 일치.

## after 대비 차이 (모바일 3회 중앙값 / 점수·LCP·TBT·전송 KB·요청·JS KB·폰트)
| 라우트(모바일 중앙값) | 점수 | LCP s | TBT ms | 전송 KB | 요청 | JS 전송 KB | JS 해제 KB | 폰트 요청/KB |
|---|---|---|---|---|---|---|---|---|
| home | 90→94 | 3.61→3.08 | 13→12 | 673→587 | 42→41 | 319→222 | 1022→665 | 1/166→1/177 |
| courses-beginner | 87→92 | 4.06→3.30 | 24→23 | 577→491 | 28→27 | 314→217 | 1007→650 | 1/166→1/177 |
| lesson-first-chat | 81→85 | 4.21→3.61 | 20→24 | 555→469 | 22→21 | 284→187 | 930→573 | 1/166→1/177 |
| guide-prompt-basics | 90→91 | 3.61→3.46 | 13→18 | 569→483 | 28→27 | 309→211 | 992→634 | 1/166→1/177 |
| prompts | 90→91 | 3.61→3.45 | 10→21 | 573→487 | 28→27 | 316→219 | 1012→654 | 1/166→1/177 |
| prompt-apology-email | 90→91 | 3.61→3.45 | 10→28 | 549→462 | 25→24 | 302→205 | 976→618 | 1/166→1/177 |
| skills | 89→93 | 3.76→3.16 | 11→11 | 549→462 | 20→19 | 287→189 | 944→586 | 1/166→1/177 |
| mcp | 87→91 | 4.06→3.46 | 19→11 | 540→454 | 20→19 | 287→189 | 944→586 | 1/166→1/177 |
| news | 88→96 | 3.90→2.86 | 16→23 | 497→384 | 18→16 | 255→158 | 854→496 | 2/193→1/177 |
| news-week | 84→89 | 4.58→3.76 | 21→12 | 599→491 | 28→26 | 275→209 | 904→653 | 3/219→1/177 |
| news-item-1 | 86→95 | 4.20→3.00 | 18→12 | 543→462 | 25→24 | 276→210 | 906→655 | 2/193→1/177 |
| board | 90→94 | 3.60→3.15 | 17→12 | 488→433 | 20→20 | 267→201 | 883→631 | 1/166→1/177 |
| login | 89→90 | 3.76→3.60 | 12→18 | 536→517 | 29→29 | 296→266 | 958→852 | 1/166→1/177 |
| search | 88→92 | 3.91→3.31 | 14→23 | 569→483 | 19→18 | 277→180 | 910→552 | 1/166→1/177 |

데스크톱(1회) 점수/LCP: home 100→100/0.81→0.77, courses-beginner 100→100/0.77→0.71, lesson-first-chat 99→100/0.85→0.68, guide-prompt-basics 100→100/0.81→0.77, prompts 100→100/0.81→0.64, prompt-apology-email 100→100/0.81→0.72, skills 100→100/0.77→0.68, mcp 100→100/0.77→0.72, news 100→100/0.76→0.64, news-week 99→100/0.89→0.79, news-item-1 100→100/0.80→0.68, login 100→100/0.65→0.72, search 100→100/0.77→0.68


## 부록: after2 전체 표

### Lighthouse 모바일(기본 프리셋, 중앙값)

| 라우트 | n | 점수(개별) | LCP s | TBT ms | CLS | FCP s | SI s | 전송 KB | 요청 | JS 전송/해제 KB | 이미지 KB | 폰트 요청/KB |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| / | 3 | 94 (90/95/94) | 3.08 | 12 | 0.000 | 1.06 | 1.06 | 587 | 41 | 222/665 | 77 | 1/177 |
| /courses/beginner | 3 | 92 (92/95/92) | 3.30 | 23 | 0.000 | 1.05 | 1.05 | 491 | 27 | 217/650 | 4 | 1/177 |
| /courses/beginner/first-chat | 3 | 85 (85/87/85) | 3.61 | 24 | 0.140 | 1.21 | 1.21 | 469 | 21 | 187/573 | 0 | 1/177 |
| /guides/basics/prompt-basics | 3 | 91 (94/91/91) | 3.46 | 18 | 0.000 | 1.06 | 1.06 | 483 | 27 | 211/634 | 6 | 1/177 |
| /prompts | 3 | 91 (91/91/95) | 3.45 | 21 | 0.000 | 1.05 | 1.05 | 487 | 27 | 219/654 | 0 | 1/177 |
| /prompts/apology-email | 3 | 91 (91/91/91) | 3.45 | 28 | 0.000 | 1.05 | 1.05 | 462 | 24 | 205/618 | 0 | 1/177 |
| /skills | 3 | 93 (93/90/93) | 3.16 | 11 | 0.000 | 1.20 | 1.20 | 462 | 19 | 189/586 | 0 | 1/177 |
| /mcp | 3 | 91 (91/95/91) | 3.46 | 11 | 0.000 | 1.06 | 1.06 | 454 | 19 | 189/586 | 0 | 1/177 |
| /news | 3 | 96 (96/96/94) | 2.86 | 23 | 0.000 | 0.91 | 0.91 | 384 | 16 | 158/496 | 0 | 1/177 |
| /news/2026-12-1w | 3 | 89 (89/92/89) | 3.76 | 12 | 0.000 | 1.06 | 1.06 | 491 | 26 | 209/653 | 41 | 1/177 |
| /news/2026-12-1w/1 | 3 | 95 (96/95/95) | 3.00 | 12 | 0.000 | 1.05 | 1.05 | 462 | 24 | 210/655 | 8 | 1/177 |
| /board | 1 | 94 (94) | 3.15 | 12 | 0.000 | 1.05 | 1.42 | 433 | 20 | 201/631 | 0 | 1/177 |
| /login | 3 | 90 (90/90/94) | 3.60 | 18 | 0.000 | 0.90 | 0.90 | 517 | 29 | 266/852 | 0 | 1/177 |
| /search | 3 | 92 (92/92/96) | 3.31 | 23 | 0.000 | 0.91 | 0.91 | 483 | 18 | 180/552 | 0 | 1/177 |

### Lighthouse 데스크톱(1회)

| 라우트 | n | 점수(개별) | LCP s | TBT ms | CLS | FCP s | SI s | 전송 KB | 요청 | JS 전송/해제 KB | 이미지 KB | 폰트 요청/KB |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| / | 1 | 100 (100) | 0.77 | 0 | 0.000 | 0.29 | 0.29 | 786 | 71 | 367/1112 | 72 | 1/177 |
| /courses/beginner | 1 | 100 (100) | 0.71 | 0 | 0.000 | 0.29 | 0.29 | 674 | 54 | 352/1075 | 4 | 1/177 |
| /courses/beginner/first-chat | 1 | 100 (100) | 0.68 | 0 | 0.033 | 0.28 | 0.28 | 695 | 54 | 345/1058 | 0 | 1/177 |
| /guides/basics/prompt-basics | 1 | 100 (100) | 0.77 | 0 | 0.000 | 0.29 | 0.29 | 688 | 56 | 357/1088 | 7 | 1/177 |
| /prompts | 1 | 100 (100) | 0.64 | 0 | 0.000 | 0.28 | 0.28 | 586 | 39 | 301/945 | 0 | 1/177 |
| /prompts/apology-email | 1 | 100 (100) | 0.72 | 0 | 0.000 | 0.28 | 0.28 | 630 | 45 | 334/1028 | 0 | 1/177 |
| /skills | 1 | 100 (100) | 0.68 | 0 | 0.000 | 0.28 | 0.28 | 656 | 47 | 321/995 | 0 | 1/177 |
| /mcp | 1 | 100 (100) | 0.72 | 0 | 0.000 | 0.28 | 0.28 | 646 | 47 | 321/995 | 0 | 1/177 |
| /news | 1 | 100 (100) | 0.64 | 0 | 0.000 | 0.24 | 0.24 | 636 | 44 | 352/1101 | 0 | 1/177 |
| /news/2026-12-1w | 1 | 100 (100) | 0.79 | 0 | 0.000 | 0.29 | 0.29 | 711 | 57 | 359/1118 | 56 | 1/177 |
| /news/2026-12-1w/1 | 1 | 100 (100) | 0.68 | 0 | 0.000 | 0.28 | 0.28 | 651 | 46 | 353/1104 | 8 | 1/177 |
| /login | 1 | 100 (100) | 0.72 | 0 | 0.000 | 0.24 | 0.24 | 593 | 48 | 303/946 | 0 | 1/177 |
| /search | 1 | 100 (100) | 0.68 | 0 | 0.000 | 0.24 | 0.24 | 684 | 45 | 324/1002 | 0 | 1/177 |

### 모바일 대표 실행(중앙 점수에 가장 가까운 실행)의 감사 상세

**/**
- LCP 요소: `div.mx-auto > div.relative > div.relative > img.object-cover` (<img alt="" fetchpriority="high" loading="eager" decoding="async" data-nimg="fill" class="object-cover object-)
- unused-javascript(총 절감 29 KB): 1b5gwc6fkl7jc.js 29/70KB
- uses-responsive-images: 통과/없음
- modern-image-formats: 통과/없음
- font-display: 통과/없음
- layout-shifts: 없음
- third-party: 없음
- render-blocking: 3l6ke9qekmhhn.css 303ms/32KB
- bootup 상위:  script 11ms, Unattributable script 5ms, 1b5gwc6fkl7jc.js script 142ms

**/courses/beginner**
- LCP 요소: `div.mx-auto > div.grid > div.relative > img.object-cover` (<img alt="" loading="eager" decoding="async" data-nimg="fill" class="object-cover object-right-bottom" style=")
- unused-javascript(총 절감 29 KB): 1b5gwc6fkl7jc.js 29/70KB
- uses-responsive-images: 통과/없음
- modern-image-formats: 통과/없음
- font-display: 통과/없음
- layout-shifts: 없음
- third-party: 없음
- render-blocking: 3l6ke9qekmhhn.css 302ms/32KB
- bootup 상위: beginner script 7ms, Unattributable script 5ms, 1b5gwc6fkl7jc.js script 134ms

**/courses/beginner/first-chat**
- LCP 요소: `article.min-w-0 > div.max-w-[760px] > header.flex > p.max-w-[640px]` (<p class="max-w-[640px] text-body-lg text-text-primary">)
- unused-javascript(총 절감 27 KB): 1b5gwc6fkl7jc.js 27/70KB
- uses-responsive-images: 통과/없음
- modern-image-formats: 통과/없음
- font-display: 통과/없음
- layout-shifts: div.mx-auto > article.min-w-0 > div.max-w-[760px] > header.flex 0.140
- third-party: 없음
- render-blocking: 3l6ke9qekmhhn.css 303ms/32KB
- bootup 상위: first-chat script 9ms, 1b5gwc6fkl7jc.js script 180ms, Unattributable script 3ms

**/guides/basics/prompt-basics**
- LCP 요소: `div#top > article#guide-article > div.relative > img.object-contain` (<img alt="" fetchpriority="high" loading="eager" decoding="async" data-nimg="fill" class="object-contain p-4" )
- unused-javascript(총 절감 28 KB): 1b5gwc6fkl7jc.js 28/70KB
- uses-responsive-images: 통과/없음
- modern-image-formats: 통과/없음
- font-display: 통과/없음
- layout-shifts: 없음
- third-party: 없음
- render-blocking: 3l6ke9qekmhhn.css 303ms/32KB
- bootup 상위: prompt-basics script 9ms, Unattributable script 5ms, 1b5gwc6fkl7jc.js script 141ms

**/prompts**
- LCP 요소: `div.pb-12 > div.mx-auto > header.max-w-[700px] > h1.mt-3` (<h1 class="mt-3 text-h1 font-bold text-text-primary">)
- unused-javascript(총 절감 28 KB): 1b5gwc6fkl7jc.js 28/70KB
- uses-responsive-images: 통과/없음
- modern-image-formats: 통과/없음
- font-display: 통과/없음
- layout-shifts: 없음
- third-party: 없음
- render-blocking: 3l6ke9qekmhhn.css 302ms/32KB
- bootup 상위: prompts script 10ms, 1b5gwc6fkl7jc.js script 151ms, Unattributable script 5ms

**/prompts/apology-email**
- LCP 요소: `div.flex > header.flex > div > p.text-body` (<p class="text-body text-text-secondary">)
- unused-javascript(총 절감 28 KB): 1b5gwc6fkl7jc.js 28/70KB
- uses-responsive-images: 통과/없음
- modern-image-formats: 통과/없음
- font-display: 통과/없음
- layout-shifts: 없음
- third-party: 없음
- render-blocking: 3l6ke9qekmhhn.css 302ms/32KB
- bootup 상위: apology-email script 7ms, 1b5gwc6fkl7jc.js script 136ms, Unattributable script 4ms

**/skills**
- LCP 요소: `div.pt-8 > div.mx-auto > div.mt-4 > p.mt-3` (<p class="mt-3 whitespace-pre-line text-body text-text-secondary">)
- unused-javascript(총 절감 29 KB): 1b5gwc6fkl7jc.js 29/70KB
- uses-responsive-images: 통과/없음
- modern-image-formats: 통과/없음
- font-display: 통과/없음
- layout-shifts: 없음
- third-party: 없음
- render-blocking: 3l6ke9qekmhhn.css 303ms/32KB
- bootup 상위: skills script 9ms, Unattributable script 3ms, 1b5gwc6fkl7jc.js script 137ms

**/mcp**
- LCP 요소: `div.pt-8 > div.mx-auto > div.mt-4 > p.mt-3` (<p class="mt-3 whitespace-pre-line text-body text-text-secondary">)
- unused-javascript(총 절감 29 KB): 1b5gwc6fkl7jc.js 29/70KB
- uses-responsive-images: 통과/없음
- modern-image-formats: 통과/없음
- font-display: 통과/없음
- layout-shifts: 없음
- third-party: 없음
- render-blocking: 3l6ke9qekmhhn.css 303ms/32KB
- bootup 상위: mcp script 10ms, Unattributable script 4ms, 1b5gwc6fkl7jc.js script 146ms

**/news**
- LCP 요소: `body.flex > main#main > section.mx-auto > p.mt-4` (<p class="mt-4 max-w-[680px] text-body-sm text-text-secondary md:text-body">)
- unused-javascript(총 절감 53 KB): 1b5gwc6fkl7jc.js 29/70KB, 3s4s0rp-p07a5.js 23/47KB
- uses-responsive-images: 통과/없음
- modern-image-formats: 통과/없음
- font-display: 통과/없음
- layout-shifts: 없음
- third-party: 없음
- render-blocking: 3l6ke9qekmhhn.css 303ms/32KB
- bootup 상위: news script 8ms, 1b5gwc6fkl7jc.js script 122ms, Unattributable script 3ms

**/news/2026-12-1w**
- LCP 요소: `div.grid > article.group/card > div.relative > img.absolute` (<img alt="" fetchpriority="high" loading="eager" width="1300" height="733" decoding="async" data-nimg="1" clas)
- unused-javascript(총 절감 29 KB): 1b5gwc6fkl7jc.js 29/70KB
- uses-responsive-images: 통과/없음
- modern-image-formats: 통과/없음
- font-display: 통과/없음
- layout-shifts: 없음
- third-party: 없음
- render-blocking: 3l6ke9qekmhhn.css 303ms/32KB
- bootup 상위: 2026-12-1w script 9ms, Unattributable script 4ms, 1b5gwc6fkl7jc.js script 169ms

**/news/2026-12-1w/1**
- LCP 요소: `div.mx-auto > div.mt-6 > div.relative > img.absolute` (<img alt="" fetchpriority="high" loading="eager" width="1300" height="733" decoding="async" data-nimg="1" clas)
- unused-javascript(총 절감 60 KB): 0a1rxg5g-vin5.js 30/30KB, 1b5gwc6fkl7jc.js 29/70KB
- uses-responsive-images: 통과/없음
- modern-image-formats: 통과/없음
- font-display: 통과/없음
- layout-shifts: 없음
- third-party: 없음
- render-blocking: 3l6ke9qekmhhn.css 302ms/32KB
- bootup 상위: 1 script 8ms, 1b5gwc6fkl7jc.js script 126ms, Unattributable script 4ms

**/board**
- LCP 요소: `section.rounded-xl > ul.mt-2.5 > li.flex > span` (<span>)
- unused-javascript(총 절감 50 KB): 1b5gwc6fkl7jc.js 29/70KB, 0a1rxg5g-vin5.js 21/30KB
- uses-responsive-images: 통과/없음
- modern-image-formats: 통과/없음
- font-display: 통과/없음
- layout-shifts: 없음
- third-party: 없음
- render-blocking: 없음
- bootup 상위: 1b5gwc6fkl7jc.js script 154ms, board script 7ms, Unattributable script 3ms

**/login**
- LCP 요소: `main#main > div.mx-auto > div.mx-auto > h1.mb-6` (<h1 class="mb-6 text-h1 font-bold text-text-primary">)
- unused-javascript(총 절감 91 KB): 2rlihwsktfrst.js 63/66KB, 1b5gwc6fkl7jc.js 28/70KB
- uses-responsive-images: 통과/없음
- modern-image-formats: 통과/없음
- font-display: 통과/없음
- layout-shifts: div.mx-auto > div.flex > button.inline-flex > span.inline-flex 0.000
- third-party: supabase.co 1KB/blk 0ms
- render-blocking: 3l6ke9qekmhhn.css 302ms/32KB
- bootup 상위: login script 7ms, Unattributable script 4ms, 1b5gwc6fkl7jc.js script 141ms

**/search**
- LCP 요소: `div.mt-4 > div.min-h-[max(28rem,calc(100svh-12rem))] > div.mt-6 > p.text-body` (<p class="text-body text-text-secondary">)
- unused-javascript(총 절감 50 KB): 1b5gwc6fkl7jc.js 26/70KB, 3s4s0rp-p07a5.js 23/47KB
- uses-responsive-images: 통과/없음
- modern-image-formats: 통과/없음
- font-display: 통과/없음
- layout-shifts: 없음
- third-party: 없음
- render-blocking: 3l6ke9qekmhhn.css 303ms/32KB
- bootup 상위: 1b5gwc6fkl7jc.js script 170ms, search script 8ms, Unattributable script 3ms

측정 환경(Lighthouse): v12.8.2, Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/158.0.0.0 Safari/537.36, benchmarkIndex 5073, 모바일 throttling=simulate(CPU x4, RTT 150ms, 1638.4Kbps)

### 라우트별 첫 로드 JS (HTML의 script src 합, 청크 파일을 로컬에서 압축해 계산)

| 라우트 | HTTP | script 수 | 해제 KB | gzip KB(서버 실제 전송≈) | brotli q5 KB(참고) |
|---|---|---|---|---|---|
| / | 200 | 10 | 621.6 | 195.3 | 185.8 |
| /courses/beginner | 200 | 10 | 625.7 | 197.3 | 187.7 |
| /courses/beginner/first-chat | 200 | 13 | 683.1 | 218.1 | 207.6 |
| /guides/basics/prompt-basics | 200 | 12 | 660.3 | 209.4 | 199.2 |
| /prompts | 200 | 12 | 644.7 | 204.0 | 194.1 |
| /prompts/apology-email | 200 | 12 | 657.0 | 209.0 | 198.8 |
| /skills | 200 | 11 | 665.3 | 209.8 | 199.6 |
| /mcp | 200 | 11 | 665.3 | 209.8 | 199.6 |
| /news | 200 | 11 | 605.9 | 190.2 | 180.8 |
| /news/2026-12-1w | 200 | 13 | 761.6 | 238.4 | 226.2 |
| /news/2026-12-1w/1 | 200 | 10 | 607.0 | 190.6 | 181.2 |
| /login | 200 | 12 | 867.7 | 260.1 | 246.0 |
| /search | 200 | 12 | 662.4 | 211.6 | 201.2 |

### 모든 페이지가 로드하는 공통 청크 (9개, gzip 합 184.1 KB)

| 청크 | 해제 KB | gzip KB | 내용 단서 |
|---|---|---|---|
| 1xwkvn894gbnj.js | 28.9 | 7.6 | next/dist |
| 3s4s0rp-p07a5.js | 167.5 | 46.5 | Hydration, IntersectionObserver |
| 1b5gwc6fkl7jc.js | 223.1 | 70.1 | react-dom, Hydration |
| turbopack-27u243h3tbor7.js | 11.5 | 4.5 |  |
| 2-rmn3h_l8xlb.js | 0.2 | 0.2 |  |
| 0wwtm-mfrvqpq.js | 29.3 | 10.8 | **Supabase 클라이언트**; supabase.co |
| 24psdx2luvqji.js | 13.7 | 3.5 |  |
| 0cz1d0mv5g_q7.js | 110.0 | 38.6 |  |
| 3yle2_cktyxn1.js | 6.4 | 2.3 |  |

### 전체 청크 상위 15 (총 48개)

| 청크 | 해제 KB | gzip KB | 공통? | 내용 단서 |
|---|---|---|---|---|
| 1b5gwc6fkl7jc.js | 223.1 | 70.1 | 공통 | react-dom, Hydration |
| 2rlihwsktfrst.js | 252.5 | 66.1 | - | **Supabase**; GoTrue, realtime, createBrowserClient, supabase.co, next/dist |
| 3s4s0rp-p07a5.js | 167.5 | 46.5 | 공통 | Hydration, IntersectionObserver |
| 0cz1d0mv5g_q7.js | 110.0 | 38.6 | 공통 |  |
| 0a1rxg5g-vin5.js | 106.1 | 30.4 | - | zod |
| 09v1tyd9-dc68.js | 64.5 | 21.8 | - | IntersectionObserver |
| 0o_r8bn-vqu3k.js | 60.4 | 20.2 | - |  |
| 0bemzp3_p1yrs.js | 48.6 | 17.1 | - |  |
| 1hltgh7qtj_qy.js | 42.4 | 15.4 | - | IntersectionObserver |
| 2sjrmc7h5cpc8.js | 39.8 | 14.9 | - |  |
| 446w2kvsuo_kv.js | 39.5 | 14.2 | - |  |
| 3zznjov6bvfls.js | 35.2 | 13.2 | - |  |
| 3vgd5s-4_feqq.js | 34.0 | 12.9 | - |  |
| 3go48qpgwn65t.js | 35.1 | 12.5 | - |  |
| 3cdpsl6u9di7f.js | 34.4 | 12.4 | - |  |

### 응답 헤더 (curl, Accept-Encoding: br,gzip, 로컬 `next start`, TTFB=워밍 후 5회 중앙값)

| 경로 | 상태 | TTFB ms | 전송/원본 B | Content-Encoding | Cache-Control | x-nextjs-prerender / postponed | X-Robots-Tag | robots 메타 |
|---|---|---|---|---|---|---|---|---|
| / | 200 | 3.7 | 30890/183843 | gzip | s-maxage=31536000 | 1 / - | - | index, follow |
| /courses/beginner | 200 | 2.8 | 17603/103644 | gzip | s-maxage=31536000 | 1 / - | - | - |
| /courses/beginner/first-chat | 200 | 3.9 | 45466/254546 | gzip | s-maxage=31536000 | 1 / - | - | - |
| /guides/basics/prompt-basics | 200 | 3.1 | 28181/137735 | gzip | s-maxage=31536000 | 1 / - | - | index, follow |
| /prompts | 200 | 4.1 | 32226/383520 | gzip | s-maxage=31536000 | 1 / - | - | index, follow |
| /prompts/apology-email | 200 | 3 | 18689/80884 | gzip | s-maxage=31536000 | 1 / - | - | index, follow |
| /skills | 200 | 4.1 | 47917/363140 | gzip | s-maxage=31536000 | 1 / - | - | index, follow |
| /mcp | 200 | 4.3 | 38796/307076 | gzip | s-maxage=31536000 | 1 / - | - | index, follow |
| /news | 200 | 3 | 13549/66118 | gzip | s-maxage=31536000 | 1 / - | - | index, follow |
| /news/2026-12-1w | 200 | 3.1 | 22888/118656 | gzip | s-maxage=31536000 | 1 / - | - | index, follow |
| /news/2026-12-1w/1 | 200 | 2.8 | 14998/74195 | gzip | s-maxage=31536000 | 1 / - | - | index, follow |
| /login | 200 | 2.6 | 9366/49537 | gzip | s-maxage=31536000 | 1 / - | - | noindex, nofollow |
| /search | 200 | 2.5 | 9489/52225 | gzip | s-maxage=31536000 | 1 / - | - | noindex, follow |
| /robots.txt | 200 | 2 | 163/496 | gzip | public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800 | - / - | - | - |
| /sitemap.xml | 200 | 1.9 | 3247/42676 | gzip | public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800 | - / - | - | - |
| /llms.txt | 200 | 2.2 | 21288/62621 | gzip | public, max-age=3600, s-maxage=86400 | - / - | - | - |
| /search-index.json | 200 | 2.1 | 81969/319930 | gzip | public, max-age=300, s-maxage=31536000, stale-while-revalidate=86400 | - / - | noindex | - |
| /opengraph-image | 200 | 1.9 | 17805/17805 | (none) | public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800 | - / - | - | - |

보안 헤더(전 HTML 공통): HSTS=max-age=31536000, X-Content-Type-Options=nosniff, X-Frame-Options=SAMEORIGIN, Referrer-Policy=strict-origin-when-cross-origin, Permissions-Policy=camera=(), microphone=(), geolocation=(), CSP=없음

### 브라우저 요청 수집 (Playwright + 시스템 Chrome, 모바일 412x823 DPR1.75, 스로틀링 없음, 캐시 비운 첫 방문)

| 라우트 | 로드 중 요청 | 로드 전송 KB | 스크롤 후 추가 요청 | 추가 KB | 폰트 요청 | 이미지 요청 | 외부 도메인 | 중복 URL | CLS(로드/스크롤후) | LCP(ms,요소) |
|---|---|---|---|---|---|---|---|---|---|---|
| / | 32 | 568 | 34 | 143 | 1 | 12 | 0 | 0 | 0/0 | 384, img |
| /courses/beginner/first-chat | 19 | 468 | 25 | 131 | 1 | 0 | 0 | 0 | 0/0 | 108, p |
| /prompts | 25 | 485 | 15 | 57 | 1 | 0 | 0 | 0 | 0/0 | 148, h1 |
| /news | 14 | 382 | 28 | 186 | 1 | 0 | 0 | 0 | 0/0 | 220, p |
| /news/2026-12-1w | 22 | 469 | 31 | 182 | 1 | 9 | 0 | 0 | 0/0 | 160, img |
| /news/2026-12-1w/1 | 22 | 460 | 23 | 124 | 1 | 1 | 0 | 0 | 0/0 | 104, img |
| /login | 27 | 515 | 18 | 75 | 1 | 0 | 2 | 1 | 0/0 | 84, h1 |

### 폰트 교체 layout shift 실험 (Slow 4G 1.6Mbps/150ms + CPU 4x, 3회; cold=캐시 비움 / warm=폰트 캐시됨 / blocked=woff2 차단=교체 없음)

| 경로 | 변형 | CLS(3회) | LCP ms(3회) | 폰트 로딩 완료 ms |
|---|---|---|---|---|
| / | cold | 0.000/0.000/0.000 | 1360/1368/1312 | 2695/2785/2751 |
| / | warm | 0.000/0.000/0.000 | 256/268/372 | 340/366/410 |
| / | blocked | 0.000/0.000/0.000 | 1188/1216/1220 | 1293/1302/1313 |
| /courses/beginner/first-chat | cold | 0.140/0.140/0.140 | 1308/1296/1384 | 2447/2429/2477 |
| /courses/beginner/first-chat | warm | 0.000/0.000/0.000 | 256/252/352 | 316/330/379 |
| /courses/beginner/first-chat | blocked | 0.140/0.000/0.000 | 1236/1244/1240 | 1273/1284/1277 |
| /news/2026-12-1w | cold | 0.000/0.000/0.000 | 1384/1360/1360 | 2708/2712/2728 |
| /news/2026-12-1w | warm | 0.000/0.000/0.000 | 280/340/272 | 376/359/346 |
| /news/2026-12-1w | blocked | 0.000/0.000/0.000 | 1304/1332/1416 | 1375/1397/1507 |
| /login | cold | 0.000/0.000/0.000 | 1356/1320/1320 | 2740/2750/2729 |
| /login | warm | 0.000/0.000/0.000 | 316/232/232 | 325/294/294 |
| /login | blocked | 0.000/0.000/0.000 | 1204/1216/1232 | 1232/1252/1268 |
| /prompts | cold | 0.000/0.000/0.000 | 1504/1456/1428 | 2467/2468/2483 |
| /prompts | warm | 0.000/0.000/0.000 | 284/360/272 | 394/440/396 |
| /prompts | blocked | 0.000/0.000/0.000 | 1164/1160/1180 | 1403/1405/1423 |
