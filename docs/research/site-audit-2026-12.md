# 프롬핏 사이트 점검 보고서 (2026-12-09 · 1·2단계 완료)

원본 근거: `docs/research/site-audit-2026-12/`
- 정적 분석 표: `audit-{seo,geo,perf,security,a11y}.md`
- 측정 요약: `after-summary.md`(1차 수정 반영본), `before-summary.md`, `after2-summary.md`(최종, 전체 라우트 표·헤더·번들·네트워크 포함)
- 측정 스크립트: `measure/*.mjs` (`node measure/lh.mjs <복사본> <라벨> <포트> 3` 이후 summarize·headers·bundle·network·fontshift·report)

## 1. 측정 환경과 결과

**환경**: Ryzen 7 9800X3D / RAM 61.7GB / Windows 11 / Node 22.20 / Chrome 158 / Lighthouse 12.8.2. 원래 폴더의 `.next`는 사용자의 3300 dev 서버가 쓰고 있어, 스크래치패드의 **복사본에서** 프로덕션 빌드(`next build` + `next start -p 3302`)를 만들어 쟀고 측정 뒤 3302를 종료했다(3300은 건드리지 않음). 복사본의 `node_modules`는 정션이 Turbopack에서 거부돼 `pnpm install --frozen-lockfile`로 새로 설치했다.
- 모바일 = Lighthouse 기본(Slow 4G 시뮬레이션 + CPU x4) **3회 중앙값**, 데스크톱 1회. 시뮬레이션 값이라 절대값보다 상대 비교용이다. 같은 PC·같은 순서·서버 워밍 후 측정. 다른 프로세스 부하(3300 dev 서버 등)는 통제하지 못했다. 라우트 간 약 ±0.45s·±3점의 노이즈가 있다.
- 게시판은 **실제 Supabase 모드이고 글이 0건**이라 `/board/[id]` 상세는 측정하지 못했다(`/board`는 측정). `/board` 측정 때문에 사용자 Supabase에 읽기 요청 약 50회가 나갔다.
- TTFB 2~5ms는 로컬 프리렌더 응답이라 실서비스 값이 아니다.

### 전/후 비교
- **전(before)** = 최종본에서 P-03(뉴스 상세 hero 우선순위)·P-06(콘텐츠 메모이제이션)만 되돌린 복사본. 그 외 수정은 성능 항목이 아니라 '전'이 없고(헤더·JSON-LD·접근성 등) 이 표에서는 '후'만 있다.
- **후1(after)** = 1단계 수정본. **후2(after2)** = 2단계 수정(AuthStatus 지연 로드·zod 제거·뉴스 첫 카드·폰트 서브셋) 반영 최종본.

**핵심 라우트 모바일 (후1 → 후2)**

| 라우트 | 점수 | LCP s | 전송 KB | JS 전송(첫 로드) KB | 폰트 요청/KB |
|---|---|---|---|---|---|
| / | 90→94 | 3.61→3.08 | 673→587 | 319→222 | 1/166→1/177 |
| /courses/beginner | 87→92 | 4.06→3.30 | 577→491 | 314→217 | 〃 |
| /courses/beginner/first-chat | 81→85 | 4.21→3.61 | 555→469 | 284→187 | 〃 |
| /guides/basics/prompt-basics | 90→91 | 3.61→3.46 | 569→483 | 309→211 | 〃 |
| /prompts | 90→91 | 3.61→3.45 | 573→487 | 316→219 | 〃 |
| /skills | 89→93 | 3.76→3.16 | 549→462 | 287→189 | 〃 |
| /news | 88→96 | 3.90→2.86 | 497→384 | 255→158 | 2/193→1/177 |
| /news/2026-12-1w | 84→89 | 4.58→3.76 | 599→491 | 275→209 | 3/219→1/177 |
| /news/2026-12-1w/1 | 86→95 | 4.20→3.00 | 543→462 | 276→210 | 2/193→1/177 |
| /board (글 0건) | 90→94 | 3.60→3.15 | 488→433 | 267→201 | 1/166→1/177 |
| /login | 89→90 | 3.76→3.60 | 536→517 | 296→266 | 1/166→1/177 |
| /search | 88→92 | 3.91→3.31 | 569→483 | 277→180 | 〃 |

- 데스크톱은 전 라우트 99~100점(후2에서 LCP 0.64~0.89s). 전체 라우트(14개)·TBT·요청 수·해제 크기는 `after2-summary.md`. TBT는 10~30ms로 노이즈 범위, CLS는 first-chat 0.140 한 곳만 문제.
- 공통 청크: 10개 280KB → 9개 184KB(gzip). 라우트별 첫 로드 JS는 대부분 약 −96KB.
- 빌드: 정적 페이지 528개 생성 **42s(P-06 전) → 4.4s(후)**. 컴파일 시간은 차이 없음.
- 응답 헤더(후2): HSTS `max-age=31536000` 전 HTML에 적용 확인, 정적 청크·폰트 `immutable 1년`, `/images/*` 1일+SWR 7일, 최적화 이미지 `max-age=86400, must-revalidate`. `/news*`·`/courses*`·`/prompts*`는 `s-maxage=31536000`+`x-nextjs-prerender: 1`(정적), `/board`는 `private, no-cache, no-store` + PPR(정적 셸 + 요청 시점 DB 읽기). 압축은 gzip만(br 없음 — `next start` 기본, 배포 플랫폼에서 달라질 수 있음). 외부 도메인 요청은 `/login`·`/signup`의 `supabase.co/auth/v1/settings` 외 0건(GA ID가 비어 있음).

### 가설 판정
| 항목 | 판정 | 근거 |
|---|---|---|
| P-01 Supabase 클라이언트가 공통 JS에 | **확정 → 수정** | 공통 청크 1개(gzip 66.5KiB)에 supabase-js, 모든 라우트 로드. 수정 후 공통에서 제거, 쿠키 있을 때만 지연 로드 |
| P-02 뉴스 PNG 9장 3.2MB | **기각**(전송 기준) | next/image가 avif 3~17KB(w=750)로 전송. 저장소 용량만 남는 문제 |
| P-03 뉴스 상세 hero lazy | 수정, **LH 이득은 미확인** | LCP 이미지 로드 지연 3.0s→0.08s지만 렌더 지연이 늘어 LH LCP는 4.06→4.20s(노이즈 범위). 스로틀 없는 실제 Chrome은 108ms vs 120ms로 차이 없음 |
| P-04 동적 서브셋 폰트 추가 요청 | **확정 → 수정** | 뉴스 데이터의 「빅·컷·펌」이 서브셋에 없어 27KB woff2 1~2개 추가. 서브셋 재생성 후 전 라우트 폰트 요청 1개. 서브셋은 +11KB(169.6→180.8KB) |
| P-05 @font-face 93개와 폰트 교체 CLS | CSS 비용(gzip ~14KB) **확정**, 교체 CLS **기각** | Slow4G+CPU x4에서 cold/warm/차단 모두 CLS 0. 동적 서브셋은 게시판 등 새 글자를 위한 안전망이라 유지 |
| P-06 getLessons 재파싱 | **확정 → 수정** | 정적 생성 42s→4.4s |

## 2. 발견 목록 (최종 상태)

| ID | 심각도 | 내용 | 조치 |
|---|---|---|---|
| SEO-01 | 높음 | 시드 모드에서 가짜 글이 index,follow로 노출될 위험 | **수정 완료**: 시드 모드(`readSupabaseEnv()===null`)면 `/board`·`/board/[id]` noindex,nofollow. 현재 측정 환경은 실모드라 이 분기가 작동하지 않음(테스트로 검증) |
| 신규 | 중간 | 실모드에서 글이 0건이어도 `/board`가 색인 허용(빈 목록 색인) | 제안: 글 수가 일정 미만이면 noindex(동작 영향이라 board-impl 확인 후) |
| SEO-02 | 높음 | 사이트맵·llms.txt에 /board 없음 | 정책대로 **'실데이터 전환 시 포함'** 제안으로 둠 |
| S-01 | 중간 | 오픈 리다이렉트(`/\t/evil.com`) | **수정 완료** |
| S-02 | 중간 | CSP 없음 | 제안 |
| S-04 | 중간 | `src/proxy.ts`가 세션 갱신 안 함 | 제안(board-impl) |
| S-05/06 | 중간 | 메모리 기반 요청 제한·제출 저장 | 제안 |
| SEO-05 | 중간 | 운영에서 `NEXT_PUBLIC_SITE_URL` 누락 시 canonical·사이트맵이 잘못됨 | 배포 체크리스트 |
| SEO-06 | 중간 | 뉴스 JSON-LD 부재 | **수정 완료** |
| SEO-03/04 | 중간 | 게시글 JSON-LD, 목록 `?page=N` canonical | 제안(board-impl) |
| GEO-08 | 높음 | /about·운영자 식별 신호 부족 | 제안 |
| P-01 | 높음 | 공통 JS에 Supabase | **수정 완료**(−96KB/라우트) |
| 신규 | 중간 | 공통 JS에 zod ~30KB(env.ts 검증이 클라이언트 경로로 유입) | **수정 완료**(env.ts에서 zod 제거) |
| P-06 | 높음 | 빌드 시 MDX 재파싱 | **수정 완료** |
| P-04 | 중간 | 폰트 서브셋에 없는 글자 | **수정 완료**(서브셋 재생성) — 뉴스 데이터를 갱신할 때마다 `font:subset` 재실행 필요 |
| 신규 | 중간 | `/news/2026-12-1w` 첫 카드 이미지 lazy → LCP 4.58s(최악), 로드 지연 3.46s | **수정 완료**(첫 카드 eager/high) — 로드 지연 0.93s, LH LCP 4.58→3.76s, 스로틀 실측 2.3→1.4s |
| 신규 | 중간 | first-chat CLS 0.14: `SafetyGateBanner`·`PrerequisiteNote`가 하이드레이션 뒤 헤더 위에 끼어 155px 밀림(폰트 무관). 두 배너가 함께 뜨는 강의는 0.318 | **수정 완료**(3절 3단계) — CLS 0.140→0, 0.318→0. 단 두 배너가 같이 뜨는 모바일은 화면을 많이 가림(4절 2번) |
| 신규 | 낮음 | `/login`에서 `auth/v1/settings` 3회 요청 | 원인: `OAuthButtons.tsx:40` effect의 fetch(코드 정독). 같은 URL 2번은 StrictMode 이중 effect로 추정(미확정). 모듈 수준 Promise 캐시 제안 |
| P-02/07/19/11 | 중간 | 이미지·직렬화 등 | P-02 기각, 나머지 제안 |
| A11-01/05/06, S-03, SEO-10/17, GEO-01/02/11 | — | 1단계 수정 | **수정 완료**(4절) |
| A11-02/03/04 | 중간 | 경계 대비, `/` 단축키, ZoomImage | 제안 |
| S-12/13 | 낮음 | `pnpm audit` 5건(전부 eslint 쪽 개발 의존성), `--prod` 0건 | 제안 |

## 3. 고친 것 (파일·이유)

**1단계**
| 파일 | 변경 | 이유 |
|---|---|---|
| `src/lib/auth/rules.ts` + `tests/unit/auth-rules.test.ts` | 제어문자·백슬래시 거부 + 출처 동일성 확인 | S-01 |
| `next.config.ts` + `tests/unit/next-config-headers.test.ts` | HSTS `max-age=31536000` | S-03 (includeSubDomains·preload 없음) |
| `src/app/contact/page.tsx` | OG 적용 | SEO-10 |
| `src/app/courses/[course]/[lesson]/_data.ts` + 테스트 | 비공개·준비 중 코스 강의 noindex | SEO-17 |
| `src/lib/seo/jsonld.tsx`, `src/app/news/**` + 테스트 | 뉴스 BreadcrumbList·ItemList·`isBasedOn` | SEO-06 |
| `src/app/glossary/page.tsx` | DefinedTerm `url` | GEO-11 |
| `src/app/llms.txt/route.ts` + 테스트 | 진단·정책·문의 링크, `## Optional` (/board 제외) | GEO-01/02 |
| `src/components/news/media/ImageMedia.tsx` + 테스트 | hero eager/high | P-03 |
| `src/lib/content/memo.ts`(신규), `index.ts` + 테스트 | 운영에서만 메모이제이션 | P-06 |
| `src/app/globals.css` + `globals-tokens.test.ts` | placeholder #656e82(5.11:1) | A11-01 |
| `SignupForm.tsx`, `LoginForm.tsx`, `ui/Input.tsx`, `mdx-components.tsx`, `WeekControls.tsx`, `UserMenu.tsx` + 테스트 | aria 연결, pre tabindex, Esc 포커스 복귀 등 | A11-05/06 외 |

**2단계**
| 파일 | 변경 | 이유 |
|---|---|---|
| `src/components/layout/AuthStatus.tsx` + `AuthStatus.test.tsx`(신규, 7건) | supabase 클라이언트를 정적 import 하지 않고, 세션 쿠키(`sb-…-auth-token`)가 있을 때만 지연 로드. 경로 변경 시 쿠키 재확인 | P-01 |
| `src/lib/supabase/env.ts` + `tests/unit/supabase.test.ts`(20건) | zod 제거, 같은 규칙·오류 메시지로 직접 검증 | 공통 JS −30KB |
| `ImageMedia.tsx`, `NewsMediaView.tsx`, `NewsCard.tsx`, `news/week/NewsCardGrid.tsx` + 테스트 | `priority` prop, 첫 카드만 eager/high | 주차 목록 LCP |
| `src/app/fonts/PretendardSubset.woff2` | `scripts/build-font-subset.mjs`로 재생성(「빅·컷·펌」 포함, +11KB) | P-04 |
| `src/lib/board/seo-robots.ts`(신규) + 테스트, `src/app/board/page.tsx`, `src/app/board/[id]/page.tsx` | 시드 모드면 noindex,nofollow. 동작·DB 변경 없음 | SEO-01 |

**3단계 (CLS)**
| 파일 | 변경 | 이유 |
|---|---|---|
| `src/components/learn/LessonNotices.tsx`(신규, 서버 컴포넌트) + 테스트 | 두 배너를 흐름 밖 `fixed` 알림 컨테이너(`pointer-events-none`, 높이 0, 배경·패딩·그림자 없음)에 담음. 모바일은 하단 막대 높이(`--mobile-bar-h`, 기본 65px+safe-area) +12px 위, md 이상 `bottom-6`, `z-40`(막대 30 < 알림 < Overlay 50·Toast 60). DOM 순서는 `LessonHeader` 앞 그대로 | 배너가 헤더·본문을 미는 현상 제거. 서버가 완료 여부를 알 수 없어(진도는 localStorage) 자리 예약 대신 흐름 밖 배치를 택함 — 예약하면 이미 끝낸 사람에게 빈 공백이 남음 |
| `SafetyGateBanner.tsx`, `PrerequisiteNote.tsx` + 테스트, `src/app/courses/[course]/[lesson]/page.tsx`, `.../all/page.tsx`, `src/app/globals.css` | 흐름용 `mb-6` 제거, 떠 있는 카드가 본문과 섞이지 않게 `shadow-popover` 추가(문구·색·`role`·`aria-label`·`data-*`는 그대로), 포커스가 가려지지 않게 `html:has([data-lesson-notices] [role=note])`에 `scroll-padding-bottom` | 배치 변경에 따른 접근성 보완 |

**4단계 (닫기 + 가림 보정, 사용자 승인: 앞 강 안내에도 닫기)**
| 파일 | 변경 | 이유 |
|---|---|---|
| `PrerequisiteNote.tsx` + 테스트 | `SafetyGateBanner`와 같은 '닫기' 버튼(같은 클래스·`type=button`, 링크 뒤 탭 순서). 닫음은 localStorage에 저장하지 않는 컴포넌트 상태이고, 강의마다 내용이 달라 **강 id 단위**(`dismissedFor===currentId`)로 기억 | SafetyGateBanner도 저장하지 않아(결정 6, 다음 방문에 다시 뜸) 같은 방식. 앞 강 안내는 강마다 다른 링크라 다른 강으로 바뀌면 그 강의 안내가 다시 떠야 함 |
| `SafetyGateBanner.tsx`, 테스트 | 두 배너가 같이 뜰 때 버튼 이름이 둘 다 '닫기'라 스크린리더가 구분 못 하므로 `aria-label`을 '안전 카드 안내 닫기' / '앞 강 안내 닫기'로 구분(보이는 글자 '닫기'를 포함해 label-in-name 충족) | 접근성 |
| `LessonNotices.tsx`(클라이언트로 전환) + 테스트, `globals.css` | 띠 쌓임 높이를 `ResizeObserver`로 재서 `--lesson-notices-h`로 발행. `scroll-padding-bottom`(막대+12+h+16)과 `body` 아래 여백(막대+12+h)을 그 값으로 잡음(md 이상은 24+h(+16)). 기존 240px/160px 추정치 제거 | 실측에서 두 장일 때 추정 padding 321px < 필요 388px(67px 부족)였고, 문서 맨 아래에서는 푸터 링크(`문의하기`·`이용약관`·`개인정보처리방침`)가 띠에 가렸음. 흐름 밖(fixed)이라 body 여백은 보이는 내용을 밀지 않음 |

**4단계 측정(모바일 412x823 DPR1.75, `next start` 복사본)**: 
- 두 장 노출(be-specific): 쌓임 311px, `--lesson-notices-h` 312px, scroll-padding 405px, body padding 389px. 앞 강 닫음 → 138px 1장(첫 장 높이와 일치), 둘 다 닫음 → 높이 0·자식 0(빈 공간 없음). first-chat 1장 132px→닫으면 0. 데스크톱 be-specific 200/84/0px.
- 닫기 클릭 전 과정에서 CLS 0(로드 시 raw도 0). 닫기 클릭 직후 남은 배너가 내려오는 이동 1건(모바일 0.108, 데스크톱 0.030)은 `hadRecentInput=true`라 CLS에서 제외된다(사용자 입력 직후 이동은 규칙상 정상).
- 키보드 Tab 220회·Shift+Tab 70회, 두 장/한 장/닫음 전 상태에서 띠·하단 막대에 가린 포커스 0개, 문서 맨 아래 푸터 링크 13개도 가림 0(이전 측정: 두 장일 때 가림 다수, 푸터 링크 3개 가림). 두 장일 때 푸터 끝 401.8px, 띠 상단 434.8px로 33px 여유.
- `MobileCopyBar`는 `TemplateFiller`·`PromptDrawer`(→ `/prompts/[slug]`)에서만 쓰이고 `LessonNotices`는 강의 페이지(`[lesson]/page.tsx`, `all/page.tsx`)에만 있어 한 화면에 함께 뜰 수 없음(import 검색으로 확인). 겹침 없음.
- 스크린샷(`cls/shots/`): `dismiss-A-both.png`(두 장) → `dismiss-B-one-closed.png`(앞 강 닫음) → `dismiss-C-both-closed.png`(둘 다 닫음), first-chat은 `firstchat-dismiss-*.png`, 문서 맨 아래 `notices-bottom-two.png`.

**CLS 측정 (Lighthouse 모바일 3회 중앙값, 전→후)**: first-chat 0.140→**0**(점수 85→92), first-chat/all 0.147→**0**(84→90), 두 배너가 뜨는 be-specific(6강) 0.318→**0**(75→91), 배너 없는 choose-tool-signup 0→0(90→90), 대조군 /courses/beginner 0→0(점수 95→92는 반복값 95/95/95 vs 92/92/95 노이즈로 판단). 데스크톱 first-chat 0.033→0, be-specific 0.081→0. Playwright 시나리오 A(새 방문자)·B(안전 카드 완료)·C(11·12·13 완료) 모두 CLS 0. 배너가 없는 경우 알림 컨테이너는 높이 0·자식 0이라 빈 공백이 없고, 헤더 y는 모든 시나리오에서 146px 고정(수정 전엔 301/516px로 밀림). 스크린샷: `site-audit-2026-12/cls/shots/`(`base-be-specific…`가 수정 전, `be-specific…`·`first-chat…`이 수정 후), 요약 `cls/cls-summary.md`.

**검증(최종, 3단계 반영)**: `tsc --noEmit` 오류 0 / `eslint src tests scripts next.config.ts` 오류 0 / `vitest run` 221파일 2113 통과·1 skipped·실패 0 / 최종 수정본의 `next build`는 **복사본에서** 통과(528 정적 페이지; CLS 수정 반영본도 복사본 빌드 통과). 원래 폴더에서는 3300 dev 서버 때문에 `next build`를 돌리지 않았다. (저장소 전체 `eslint .`는 `sim/` 기존 스크립트에서 오류 20건, 이번 수정과 무관.) 이 환경의 `pnpm` CLI가 `packageManager` 9.15.9 전환에서 실패해 폰트 서브셋은 `node scripts/build-font-subset.mjs`로 직접 실행했다.

**주의할 부작용**: 로그인 직후 헤더 갱신은 같은 탭에서 경로가 바뀔 때 일어난다(경로 변경 없이 쿠키만 생기면 다음 렌더까지 그대로). 모든 코드블록이 탭 정지점이 됨. 로그인은 서버 오류에도 입력이 invalid로 표시됨. HSTS는 운영이 HTTPS 전용일 때만 안전. 여러 파일이 CRLF라 `git diff`에 경고가 보이고 저장 훅이 `_data.ts`를 재포맷했다. 서브셋이 이번에 +11KB 커졌다(뉴스 갱신 때마다 재생성 필요).

## 3-1. 5단계: 남은 항목 일괄 처리 (사용자 승인: 코드로 고칠 수 있는 것 전부)

| # | 항목 | 결과 | 파일 |
|---|---|---|---|
| A | `/login` 중복 요청 | `OAuthButtons`의 settings fetch를 모듈 수준 Promise 캐시(키 `url\|key`)로. 실패는 캐시에서 빼 다음 마운트에서 재시도, 진행 중 요청은 공유(StrictMode 이중 effect 포함). `/signup`도 같은 컴포넌트라 같은 문제였고 같이 해결. `LoginForm`·`SignupForm`·`AuthStatus`에는 다른 settings fetch 없음. 감사의 3회는 dev StrictMode 이중 실행 + 이 effect로 추정 | `OAuthButtons.tsx`, `OAuthButtons.test.tsx`(5건) |
| B | A11-02 | 감사가 지정한 `Checkbox` 상자·`QuizOption` 라디오 원 테두리만 `border-border-strong`→`border-border-input`(흰 바탕 대비 1.39:1→4.02:1, 3:1 충족). 토큰은 그대로, 글자 든 옵션 버튼 테두리는 1.4.11 면제라 미변경 | `Checkbox.tsx`, `QuizOption.tsx`, `border-contrast.test.tsx` |
| B | A11-03 (2.1.4) | `/` 단축키 제거, Ctrl/⌘+K만 유지(Alt 동반 시 무시). 화면 힌트는 원래 Ctrl K뿐이라 `/`는 안내된 적 없음. **`/`로 검색을 열던 동작이 사라지는 제품 판단 사항** | `SearchShortcut.tsx`, 테스트 4건 |
| B | A11-04 (2.2.2) | `ZoomImage`에 '움직임 멈추기' 버튼(`aria-pressed`, 키보드 조작, 애니메이션 `pause/play`), `prefers-reduced-motion` 변경 구독. 이미지 크기·확대 동작 그대로 | `ZoomImage.tsx`, 테스트 8건 |
| C | 영문 표기 | **Promptfit로 통일.** 근거: 기계가 읽는 표면(llms.txt 제목, JSON-LD `alternateName`, OG)과 `README.md`, 코드 단일 출처 `SITE.nameEn`이 모두 Promptfit. PromptFit은 코드에선 `Footer.tsx:93` 하나, 나머지는 초기 설계 문서 4개와 `sim/v2/ui/**/*.json` 9개(역사 기록·시뮬 산출물). `content/`·`public/`에는 두 표기 모두 0건. `Footer`가 `SITE.nameEn`을 쓰게 함. 한글 '프롬핏' 무변경 | `Footer.tsx`, `brand-name.test.ts` |
| D | GEO 구조 | Organization `@id`(`${SITE.url}/#organization`) 공용화, WebSite·Article·Course·카탈로그가 같은 `@id` 참조(Article은 이름·URL 인라인 유지). **`sameAs`는 코드·문서 어디에도 공식 채널 주소가 없어 생략**(운영자가 주면 `organizationJsonLd()`에만 추가). 뉴스 발행일·수집 기간을 `<time dateTime>`으로(보이는 글자 동일). 네이버(`naver-site-verification`)·빙(`msvalidate.01`) 소유확인을 env(`NEXT_PUBLIC_NAVER_SITE_VERIFICATION`, `NEXT_PUBLIC_BING_SITE_VERIFICATION`)로 주입, 비면 출력 없음(`.env.example`에 빈 슬롯). Google 소유확인은 원래 코드에 없음 | `jsonld.tsx`, `catalog/jsonld.ts`, `page.tsx`, `layout.tsx`, `seo/verification.ts`, `NewsDetailHeader.tsx`, `WeekHeader.tsx`, 테스트 다수 |
| D | 학습 크롤러 정책 | **정책 변경 없음**, `robots.ts`에 현황 주석 + `robots.test.ts`에 현상 고정 테스트. GPTBot·OAI-SearchBot·ClaudeBot·Claude-User·PerplexityBot·Google-Extended는 명시 허용(`/api/`·`/dev/` 차단). ChatGPT-User·anthropic-ai·CCBot·Applebot-Extended·Bytespider·cohere-ai·Meta-ExternalAgent·Yeti·Daumoa·Bingbot은 개별 규칙 없이 `*` 규칙(허용)을 따름. 학습 수집 차단은 없음(차단은 운영자 결정, GEO-05) | `robots.ts`, `robots.test.ts` |
| E1 | 본문 스크린샷 `next/image` | **적용.** 기존은 webp `<img>`+width/height뿐이라 srcset·avif 없이 원본 크기를 전부 받았음. 모바일(412px DPR1.75)에서 이미지 전송량: choose-tool-signup 203→37KB(-82%), what-not-to-share 134→74(-45%), files-and-images 539→57(-89%), first-chat 80→73(-9%, 애니메이션 webp는 최적화 안 됨). LH 점수·LCP는 노이즈 범위(이미지가 접힌 탭 안·lazy), files-and-images는 총 전송 974→517KB(-47%). CLS 0 유지, HTML +0.8~1.4KB(gzip). 확대 그림(`ZoomImage`)은 흐려지지 않게 `sizes`를 원본 가로로 | `Figure.tsx`, `ZoomImage.tsx`, `figure-sizes.ts`, 테스트 2개 |
| E2 | 강의 패널 지연 렌더 | **효과 없음, 미적용.** 숨은 패널은 서버 렌더 HTML이라 지연하려면 구조 변경 필요. 상한 실험(practice·check 패널 통째 제거): HTML gzip -19~20%, DOM 812→617이지만 LH 총 전송 -2%, 점수·LCP는 노이즈 안. 구현하면 SEO·Ctrl+F·`#practice` 이동 위험 | - |
| E3 | 카탈로그 직렬화 축소 | **효과 없음, 미적용.** 목록은 이미 슬림. 필드를 전부 뺀 상한 계산에서도 `/skills` 48.0KB→-1.6KB(-3.4%), `/mcp` 38.8KB→-1.2KB(-3.1%) gzip. 기준 10% 미달 | - |
| F | 폰트 서브셋 점검 | `scripts/font-subset-check.mjs`(woff2 cmap을 의존성 없이 직접 파싱, 글자 수집은 `font-chars.mjs`의 `SOURCES` 공용) + `tests/unit/font-subset-check.test.ts`(기본은 fixture 단위 테스트, 실제 저장소 검사는 `FONT_SUBSET_STRICT=1`일 때만) + `package.json`의 `check:font`. woff2 재생성은 안 함(뉴스 확정 뒤). **현재 누락 20자**: 뉴스 `2026-12-1w.ts`의 겸·닷·덟·렛·룸·뤘·뺏·앙·웬·줌·즌·콤 12자, 그 밖에 ≡(U+2261, 03-safety-card-1.mdx), ⊃(U+2283, search/typo.ts), 站(U+7AD9, skills.json), 🌐·🎯(skills.json), 뜀·잼·튄(코드·CSS 주석, 화면에 안 그려질 수 있음). 뉴스 게시·콘텐츠 변경 뒤 `pnpm check:font` → 실패하면 `pnpm font:subset` | `font-subset-check.mjs`, 테스트, `package.json` |
| G | 개발 의존성 | `pnpm audit` 5건(critical 1, high 2, moderate 2; 전부 dev, `--prod`는 0건). cross-spawn 3건(7.0.6)은 7.1.2로 올려 해결(eslint가 `^7.0.6`, 같은 메이저). **minimatch 2건은 보류**: 패치가 11.x인데 typescript-estree가 `^10.2.2`를 요구해 메이저가 다름(override 위험), eslint 글롭 처리에서만 쓰여 실제 위험 낮음. 결과 5→2건. `pnpm-lock.yaml`의 cross-spawn 항목만 직접 교체(복사본에서 전체 갱신하면 락 형식·rolldown 등 변경이 커서). **원본 `node_modules`는 아직 7.0.6**: 3300 서버를 멈춘 뒤 `pnpm install`이 필요. 복사본에서 `pnpm install --frozen-lockfile`·`next build` 통과 | `pnpm-lock.yaml` |
| H | CSP Report-Only | `Content-Security-Policy-Report-Only` 헤더 도입(강제 아님, `report-uri`·`report-to` 없음, 위반은 브라우저 콘솔로만). 지시어: `default-src 'self'`, `script-src 'self' 'unsafe-inline' https://www.googletagmanager.com`(Next 부트스트랩·`PromptList` 부트 스크립트·`ga-init` 때문), `style-src 'self' 'unsafe-inline'`, `img-src 'self' data: blob: https:`, `font-src 'self' data:`, `connect-src 'self' https://*.supabase.co wss://*.supabase.co`+GA 수집 주소, `frame-src https://www.youtube-nocookie.com`, `media-src`, `manifest-src`, `worker-src`, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`, `frame-ancestors 'self'`. 개발 모드에서만 `unsafe-eval`·`ws:` 추가. **브라우저·빌드 검증은 못 함** | `next.config.ts`, `src/lib/security/csp.ts`(+테스트), `next-config-headers.test.ts` |
| I | S-05/06 (코드 변경 없음) | 현재: `rate-limit.ts`는 인스턴스 메모리 슬라이딩 윈도라 서버리스에서 인스턴스가 늘면 한도도 늘고, 키는 `x-forwarded-for` 첫 값(Vercel이 아니면 위조 가능), `RATE_LIMIT_SALT`가 없으면 고정 솔트. `course-request`·`error-report` 제출은 서버 메모리에만 있어 재시작·확장 시 사라지고 `course-request`는 상한이 없음. 선택지: (1) Supabase 테이블에 제출 insert + 시간창 카운트(새 인프라 없음, 지연·DB 부하, 스키마는 `supabase/` 소유 세션과 조율), (2) Upstash Redis/Vercel KV(`@upstash/ratelimit`, 정확한 분산 제한, 새 서비스·비용·env), (3) Vercel Firewall rate limit(코드 변경 없이 앞단에서, 플랜 제한). 어느 쪽이든 운영 전 `RATE_LIMIT_SALT` 설정이 선행. 지금 할 수 있는 안전한 소수정: `course-request`에 배열 상한 추가 | - |

**5단계 GEO 콘텐츠 제안(변경 안 함)**: 가이드 H2를 질문형으로(`prompt-basics.mdx` "1. 구체적으로 묻기"→"프롬프트를 구체적으로 쓰는 방법은?") + 글 맨 위 40~60단어 '한 줄 답' 블록; `13-hallucination-fact-check.mdx`는 접힌 `<More><Concept>` 안의 정의를 도입부로; `/glossary`는 'X란?' 정의형 첫 문장; 도구별 가이드는 'ChatGPT 가입은 어떻게 하나요?' 같은 질문형 H2; 프롬프트 템플릿 상세는 '언제 쓰나요?' H2 + 한 문장 답; 사실 주장에 공식 문서 링크.

**next 버전**: 설치 16.5.0, npm `latest` 16.5.1(canary 16.6.0-canary.10). 16.5.1은 GitHub 릴리스 노트가 없어 변경·보안 수정 여부를 확인하지 못함. 패치 범프라 위험은 낮아 보이나 내용 확인 뒤 `next`·`eslint-config-next`·`@next/mdx`를 함께 올리길 제안(미적용).

**CSP enforce 전환 전 걸림돌(제안)**: ①인라인 스크립트 3종 줄이기(`VIEW_BOOT_SCRIPT`는 해시 허용 또는 제거, `ga-init`은 정적 파일 분리), ②Next 자체 인라인 스크립트는 nonce(동적 경로만)·`experimental.sri` 검토, ③콘솔 위반을 일정 기간 모은 뒤 `img-src https:`를 호스트 목록으로 좁힘, ④AdSense 도입 전 `pagead2.googlesyndication.com` 등 허용 추가, ⑤끝나면 헤더 이름만 `Content-Security-Policy`로. 브라우저에서 볼 경로: `/`, 영상 있는 강의, `/login`, `/signup`, `/prompts`, `/news`, `/board`.

## 4. 제안만 한 것
1. **CSP**(Report-Only부터), COOP. 걸림돌: GA 초기화, `PromptList.tsx:30` 인라인 스크립트, Next 인라인, 향후 AdSense.
2. ~~**두 배너 동시 노출 시 모바일 가림**~~ → **4단계에서 (a) 앞 강 안내 닫기 추가로 해결**(아래 3장). 원래 지적: 두 배너 동시 노출 시 모바일 가림: 안전 카드 미완료 + 앞 강 미완료인 새 방문자(예: 6강)는 알림 두 장이 합쳐 304px로 첫 화면의 약 37%를 덮고 본문 일부를 가린다. 닫기 버튼은 안전 카드 배너에만 있다. 선택지: (a) 앞 강 안내에도 '닫기' 추가(권장, 작은 변경), (b) 모바일에서는 한 번에 한 장만 표시(안전 카드 우선), (c) 두 안내를 한 카드로 합치기. UI 변경이라 사용자 결정 필요.
3. 뉴스 PNG 사전 변환(저장소 용량), 본문 스크린샷 `next/image` 전환, 강의 패널 지연 렌더, 카탈로그 직렬화 축소.
4. 서브셋 재생성을 뉴스 발행 파이프라인(또는 CI)에 포함. 동적 서브셋 @font-face 14KB는 안전망이라 유지.
5. A11-02(경계 토큰), A11-03(`/` 단축키 옵션화), A11-04(ZoomImage 일시정지).
6. GEO: /about·운영자 식별, Organization `@id`·`sameAs`, 질문형 H2·정의 문장·외부 출처, 뉴스 `<time>`, 네이버·빙 소유확인 슬롯, 학습 크롤러 정책, 영문 표기 통일(`site.ts:32` Promptfit vs `Footer.tsx:93` PromptFit).
7. S-05/06 외부 저장소화, 개발 의존성 갱신, next 패치 확인, 배포 체크리스트(`NEXT_PUBLIC_SITE_URL`, 문의 메일, HTTPS 전용).
8. `/login` 중복 요청: `OAuthButtons`의 settings fetch를 모듈 수준 Promise로 캐시.
9. **빈 `/board` noindex**(글이 일정 수 미만일 때), 사이트맵·llms.txt 포함은 실데이터 전환 시.

## 5. 게시판 소유 세션(board-impl)에 남은 항목
- 이번에 직접 처리: SEO-01(시드 모드 noindex; 성능 외 SEO 보강으로 board 파일 2개에 `robots` 한 줄씩 + 새 파일 1개).
- 남음: SEO-03/04(게시글 JSON-LD, `?page=N` canonical·페이지네이션), S-04(`src/proxy.ts` 세션 갱신, 요청마다 DB 조회 1회 추가), 조회수 스로틀 우회·링크 3개 제한 우회, 빈 목록 noindex, A11-B1~B5(순위 숫자 대비 등). 게시판 상세는 DB에 글이 없어 성능 측정을 못 했다.

## 6. 측정·검증하지 못한 것
- 게시판 상세(`/board/[id]`) 성능, 로그인 상태(실제 세션)의 헤더·번들 동작(가짜 쿠키로 지연 로드까지만 확인, 인증 요청은 하지 않음).
- 실서비스 네트워크(CDN·brotli·TTFB·캐시 적중). 로컬 `next start` 값만 있다.
- P-03(hero 우선순위)의 LH 이득, P-06 외 메모이제이션의 런타임 영향(TTFB는 프리렌더라 차이 없음).
- 스크린리더 실측, ZoomImage 총 재생 시간, Rich Results 검증, next 최신 패치 확인.
- (해소) 고정 알림의 포커스 가림·`MobileCopyBar` 겹침은 4단계에서 실측으로 확인. 남은 한계: 글자 크기 150% 이상·가로 모드는 측정하지 않음.
- 실제 Slow 4G 환경의 INP(TBT로만 대체), 데스크톱은 1회 측정.
- 원래 폴더에서의 `next build`(3300 dev 서버 충돌 회피로 복사본에서만 확인).
- 라우트 간 ±0.45s·±3점 노이즈가 있어, 효과가 작은 변경(P-03, P-06의 런타임)은 이 측정으로 식별되지 않는다.
