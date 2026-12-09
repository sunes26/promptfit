# 프롬핏 SEO 정적 점검 (코드·설정 읽기 전용, 2026-12-09, 브랜치 fix/sim-round1)

범위: src/app 전 라우트, src/lib/seo/*, src/proxy.ts, next.config.ts, sitemap/robots/manifest/llms.txt. 빌드·서버 실행 없음, 외부 URL 접근 없음(스킬 체크리스트는 불러오지 않고 코드 기준으로 점검). `.env*` 값은 적지 않았다.
표기: "추정" = 코드만으로 확정 못 한 판단. 게시판 소유 파일(src/app/board, src/components/board, src/lib/board)은 '게시판세션 이관'.

## 1. 요약
- 잘 된 점: 모든 공개 페이지가 `pageOpenGraph`로 canonical·OG·Twitter(이미지 포함)를 일관되게 넣음. 로그인·가입·내 학습·검색·글쓰기·dev·코스 완료·경험자 안내는 noindex. 없는 슬러그는 `notFound()` + `ensureStatic="navigation"`으로 첫 응답부터 404. 사이트맵은 noindex 대상(검색·로그인·/all·?tab)을 제외했고 lastModified도 콘텐츠의 lastVerified로 계산(현재 시각 아님). 강의·가이드·프롬프트·카탈로그에 Article/BreadcrumbList/Course/ItemList JSON-LD 적용.
- 가장 큰 위험: 게시판이 사이트맵·llms.txt에 없고(색인 경로가 내부 링크뿐), Supabase 미연결(시드) 모드에서 가짜 글이 noindex 없이 그대로 색인될 수 있음(SEO-01, SEO-02).

## 2. 발견 표

| ID | 심각도 | 위치(파일:줄) | 근거 | 권장 조치 | 안전 수정 가능 여부 |
|---|---|---|---|---|---|
| SEO-01 | 높음 | src/app/board/page.tsx:15-21, src/app/board/[id]/page.tsx:42-55, src/lib/board/repository/index.ts:16, src/proxy.ts:15-22, src/lib/board/post-exists.ts:21 | 시드 여부를 가르는 코드는 `readSupabaseEnv() === null` 하나뿐이고(repository/index.ts:16, post-exists.ts:21, board/write/page.tsx:34), 이 값이 메타데이터·robots·사이트맵에는 전혀 쓰이지 않는다. 그래서 환경 변수가 빠진 채 배포되면 `/board`와 `/board/<시드 id>`(가짜 작성자 "마카롱좋아", 조회수·추천 수치 등, lib/board/data/*)가 200 + index,follow로 나간다. 헤더·푸터 NAV(site.ts `NAV`, Footer.tsx:31)가 모든 쪽에서 /board를 링크하므로 크롤러가 발견한다. 시드 상세는 proxy도 존재하는 글로 보고 통과시킨다. | 시드 판별 함수(예: `isBoardSeedMode() = readSupabaseEnv() === null`)를 하나 만들고, 시드면 목록·상세 metadata에 `robots: { index: false, follow: false }`를 넣는다. 가능하면 proxy 응답에 `X-Robots-Tag: noindex`도 추가. 운영 배포에서 env 누락 시 빌드·헬스체크가 실패하게 하는 방안도 검토. | 게시판세션 이관 (proxy.ts는 /board 전용이라 같이 이관 권장) |
| SEO-02 | 높음 | src/lib/seo/urls.ts:34-114, src/app/llms.txt/route.ts:24-35, src/app/sitemap.ts | `getCanonicalUrls()`에 /board·/board/<id> 항목이 없다(news 블록 95-109줄 다음에 바로 glossary 110줄). llms.txt에도 게시판이 없다. 반대로 /news는 목록·주차·기사까지 모두 있다. 실데이터 운영 시 글이 사이트맵으로 발견되지 않고, 목록 2쪽 이후 글은 canonical이 /board로 모이는 탓에(SEO-04) 상세로 가는 길이 약하다. | 실DB 모드일 때만 /board와 공개 글(status=visible)을 사이트맵에 포함(lastModified=updated_at). 시드 모드면 제외(SEO-01과 같은 판별 함수 재사용). 글 수가 많아지면 sitemap을 분할(generateSitemaps). | 사이트맵 쪽은 안전(urls.ts 수정). 판별 함수·글 조회는 게시판세션 이관 |
| SEO-03 | 중간 | src/app/board/[id]/page.tsx:42-72, src/components/board/detail/PostDetail.tsx | 게시글 상세에 JSON-LD가 없다(BreadcrumbList·DiscussionForumPosting/Article 모두 없음; PostBreadcrumb.tsx는 화면용 nav만). OG 이미지는 공용 이미지. 제목은 `"<제목> \| 게시판"`에 템플릿이 `\| 프롬핏`을 붙여 `제목 \| 게시판 \| 프롬핏`(구분자 3단). description은 본문 첫 문단 120자(빈 본문이면 빈 문자열이 될 수 있음, 추정). | 상세에 BreadcrumbList + DiscussionForumPosting(작성자·datePublished·댓글 수) 추가. description 빈 값 폴백(예: 분류+제목). 제목은 `title: post.title`만 두고 템플릿에 맡겨도 충분. | 게시판세션 이관 |
| SEO-04 | 중간 | src/app/board/page.tsx:18-19 | 분류·정렬·페이지 쿼리가 붙은 모든 주소가 canonical=/board. 2쪽 이상(`?page=2`)과 분류 탭(`?category=question`)이 1쪽으로 합쳐져 그 목록에만 있는 글의 색인 경로가 약해진다. Google은 rel=prev/next를 더는 쓰지 않으므로 페이지네이션은 '자기 자신 canonical + 일반 a 링크'가 표준이다. 현재 BoardPagination은 일반 `<Link>`라 크롤은 가능. | 정책 선택: (a) 지금처럼 모으되 SEO-02의 사이트맵으로 글을 직접 제출, (b) `?page=N`은 자기 canonical, 정렬 변형만 /board로 모음. 빈 분류·범위 밖 페이지는 noindex. | 게시판세션 이관 |
| SEO-05 | 중간 | src/lib/site.ts:19-27, :36-41 | `SITE.url`은 NEXT_PUBLIC_SITE_URL 없으면 Vercel 운영 도메인(기본 *.vercel.app) → 배포 주소(VERCEL_URL) → `http://localhost:3000` 순으로 폴백. 변수 누락 시 canonical·og:url·사이트맵·robots의 sitemap·JSON-LD가 vercel 주소 또는 localhost를 가리킨다(`.env.example`도 localhost로 안내, 운영 변수 직접 입력 주석 있음). 미리보기 배포도 같은 방식으로 자기 주소를 canonical로 삼는다(미리보기 noindex는 Vercel 기본 헤더에 의존, 추정). | 운영 배포 전 NEXT_PUBLIC_SITE_URL 설정 확인을 배포 체크리스트에 넣고, 운영(VERCEL_ENV=production)인데 값이 비었거나 localhost면 빌드에서 경고/실패하는 검사 추가. | 안전(site.ts에 경고 로직) — 운영 도메인 값 자체는 사용자 결정 |
| SEO-06 | 중간 | src/app/news/[week]/page.tsx:28-52, src/app/news/page.tsx:14-41 | 뉴스 주차 페이지에 JSON-LD가 전혀 없다(BreadcrumbList·ItemList 없음; Breadcrumb 컴포넌트는 baseUrl을 안 넘겨 JSON-LD를 안 낸다 — WeekHeader.tsx:17, NewsDetailTopBar.tsx:26). 목록 /news도 JSON-LD 없음. 기사 상세만 Article(news/[week]/[id]/page.tsx:72-81)이고 BreadcrumbList는 없다. | 주차: BreadcrumbList + ItemList(기사 목록), 상세: BreadcrumbList 추가, 목록: ItemList(주차). 이미 `breadcrumbJsonLd`/`itemListJsonLd`가 있어 재사용만 하면 됨. | 안전 (news 페이지 수정; news/data 제외) |
| SEO-07 | 중간 | src/components/news/list/LatestIssueCard.tsx, src/app/news/page.tsx:21-40 | /news 목록은 `getLatestWeek()` 한 주차 카드만 보여 준다("주차별 모아보기" 제목인데 최신호 1개). 지금은 주차가 1개(2026-12-1w)라 문제없지만, 새 주차가 쌓이면 이전 주차 /news/<week>는 목록에서 링크가 사라져 사이트맵·llms.txt 외에 내부 링크가 없는 고아가 된다(추정, 현재는 미발생). 기사 간 이전/다음·주차 간 이동 링크는 별도 확인 못 함. | 이전 주차 아카이브 목록(페이지네이션 또는 연·월 묶음) 추가. | 안전 (news 목록 컴포넌트; 데이터 제외) |
| SEO-08 | 낮음 | src/lib/seo/jsonld.tsx:27-38, src/app/page.tsx:115 | WebSite JSON-LD에 SearchAction이 없다. 다만 Google이 사이트링크 검색창을 2024년에 종료했고 /search는 noindex라 넣을 실익이 작다. Organization은 홈에만 있고 logo가 SVG(/icon.svg)라 Google 로고 요구(래스터 권장)에는 못 미칠 수 있다(추정). FAQPage는 사이트 성격상 미적용이 맞다(Google FAQ 리치결과 대상 제한). | SearchAction은 생략해도 무방. Organization logo는 512px PNG(/icons/icon-512.png)로 교체 검토. | 안전 (jsonld.tsx, page.tsx) |
| SEO-09 | 낮음 | src/lib/seo/jsonld.tsx:114 | 모든 Article의 `image`가 공용 `/opengraph-image` 하나. 뉴스 기사는 자체 이미지가 있어도(NewsMediaView) 쓰이지 않고, 스킬·MCP 항목은 항목별 OG 이미지를 갖지만(`images: null`, CatalogItemPage.tsx:57) JSON-LD에는 안 맞는다. 리치 결과·소셜 미리보기 품질 면에서 약함. | 항목별 이미지 경로를 `ArticleInput.image`로 받기. 뉴스는 대표 이미지가 있으면 사용. | 안전 (jsonld.tsx 확장, 호출부 일부) |
| SEO-10 | 낮음 | src/app/contact/page.tsx:7-11 | `pageOpenGraph`를 쓰지 않는 공개 색인 페이지(사이트맵 포함). 페이지 자체 openGraph가 없어 루트 layout의 사이트 공용 OG 제목·설명(layout.tsx:29-36)이 그대로 상속된다 — 공유 시 제목이 '문의하기'가 아니라 사이트 대표 문구로 나옴. login/signup(noindex)도 같은 상태지만 영향은 없음. | `...pageOpenGraph({ path: "/contact", title, description })` 추가. | 안전 |
| SEO-11 | 낮음 | src/app/login/page.tsx:8-9, src/app/signup/page.tsx:8-9, src/app/board/write/page.tsx:20-21, src/app/courses/[course]/page.tsx:49-50 | noindex 페이지에 canonical을 함께 둔 곳이 있다(login·signup·write·비공개 코스). noindex + 자기 canonical은 문제는 아니나 신호가 섞여 보인다(complete/experienced 페이지는 "noindex 쪽이라 canonical은 두지 않는다" 방침으로 일관됨). | 방침 통일: noindex면 canonical 제거. | login·signup·코스는 안전, write는 게시판세션 이관 |
| SEO-12 | 낮음 | src/app/news/page.tsx:10, src/lib/site.ts NAV, WeekHeader.tsx:17 | 같은 섹션 이름이 "AI 최신소식"(title), "최신 소식"(메뉴·푸터), "최신소식"(빵부스러기)으로 제각각. 브랜드 키워드 일관성·SERP 제목과 메뉴명 불일치. | 한 표기로 통일. | 안전 |
| SEO-13 | 낮음 | src/lib/seo/urls.ts:110, src/components/layout/Footer.tsx | /glossary는 헤더·푸터 어디에도 링크가 없고 MDX 본문의 용어 링크(Term.tsx)와 사이트맵으로만 닿는다 → 내부 링크 약한 준고아. | 푸터 또는 가이드 목록에 '용어 풀이' 링크 추가. | 안전 |
| SEO-14 | 낮음 | src/app/robots.ts:5-23 | AI 크롤러 6종 규칙이 `*` 규칙과 동일(allow "/", disallow 동일)이라 실효 차이 없음(의도는 명시적 허용 표명). Disallow는 /api/, /dev/뿐: /auth/callback(리다이렉트 라우트), /search-index.json(헤더로 noindex, next.config.ts:73-76)은 막지 않음 — 의도적(noindex 읽히게)이나 `/auth/`는 크롤 낭비. 환경별 분기 없음: 미리보기·스테이징에서도 allow. | `/auth/` 추가. 비운영 환경에서는 `disallow: "/"` 분기 검토. 규칙 중복은 정리하거나 주석으로 의도 유지. | 안전 |
| SEO-15 | 낮음 | src/proxy.ts:10-22, src/lib/board/post-exists.ts:32-36 | 크롤러의 `/board/<id>` 요청마다 DB 조회(타임아웃 2초). 조회 실패·비정상 응답은 `true`로 통과시켜(32·36줄) 페이지가 판단하게 한다 — 장애 중에는 없는 글도 200 셸 + 페이지 내 notFound가 되어 소프트 404가 될 수 있다(Cache Components 특성상 notFound는 상태코드를 못 바꾼다고 코드 주석에 명시, 추정). 반대로 캐시가 없어 크롤러 부하가 DB로 직행. 404 재작성 경로 `/_board-post-not-found`(proxy.ts:13)는 없는 경로라 정상 404(not-found 화면은 noindex). | 장애 시 5xx(503)로 응답하는 쪽이 소프트 404보다 안전하다는 점 검토. 존재 확인 결과를 짧게 캐시(예: Edge/메모리 30초). | 게시판세션 이관 |
| SEO-16 | 낮음 | src/app/not-found.tsx:17 | 404 화면의 OG `url`이 "/"로 설정됨(공유 시 홈으로 표기). noindex라 색인 영향은 없음. | url 생략 또는 의도 주석. | 안전 |
| SEO-17 | 낮음 | src/app/courses/[course]/[lesson]/_data.ts:39-41, :76-90 | 강의 페이지는 `getVisibleCourses()` 전체(준비 중 코스 포함)를 정적 생성하는데 lessonMetadata에는 robots 분기가 없다. 사이트맵은 open 코스 강의만 포함(urls.ts:62-68대). 준비 중 코스에 강의 파일이 생기면 색인 가능한 강의가 사이트맵 밖에 존재하게 됨(추정, 현재 데이터에서 발생 여부 미확인). 코스 페이지는 이미 `isCourseIndexable`로 noindex 처리(courses/[course]/page.tsx:50). | lessonMetadata에도 `isCourseIndexable(course)`이면 robots 생략, 아니면 noindex. | 안전 |
| SEO-18 | 낮음 | src/app/board/page.tsx:35-45, src/components/board/list/BoardEmpty.tsx | 실DB 모드에서 글 0건이거나 존재하지 않는 `?page=99`, 빈 분류도 200 + index. 빈 목록 noindex 분기 없음(부족 콘텐츠 색인 위험). 목록 JSON-LD(ItemList)와 Breadcrumb도 없음. | `result.posts.length === 0`이면 noindex(generateMetadata로 전환 필요), 범위 밖 page는 /board로 리다이렉트 또는 noindex. | 게시판세션 이관 |
| SEO-19 | 낮음 | src/components/board/detail/PostBody.tsx 등 | 사용자 작성 글이 색인되므로 스팸 방지가 SEO에도 관련. 현재 본문은 텍스트 렌더이고 링크(`<a>`) 렌더 코드는 발견하지 못했음(grep). 링크 렌더가 추가되면 `rel="ugc nofollow"` 필요. DB 쪽 링크 수 제한(board_too_many_links) 있음. | 향후 링크 렌더 시 rel 지정. | 게시판세션 이관(참고) |
| SEO-20 | 낮음 | src/app/manifest.ts:5-20, src/app/layout.tsx:46-52 | 점검 결과 이상 없음: manifest 아이콘 3종 파일 존재(public/icons), theme_color·viewport 일치, `<html lang="ko">`(layout.tsx:55), metadataBase·title template·description 설정(26-37). 단 layout `twitter`는 card만 있고(37) twitter:site/creator 없음(선택 사항). | 필요 시 twitter site 추가. | 안전(선택) |

## 3. 라우트별 점검표 (메타·canonical·robots·JSON-LD)

| 라우트 | title/description | canonical | robots | JSON-LD | 비고 |
|---|---|---|---|---|---|
| / | absolute 사이트 제목 (page.tsx:29-34) | O | 색인 | WebSite+Organization (page.tsx:115) | OK, SEO-08 |
| /courses | O | O | 색인 | O | OK |
| /courses/diagnostic | O | O | 색인(사이트맵 포함) | O | OK |
| /courses/[course] | O | O | `isCourseIndexable` 아니면 noindex | Course 등 | OK |
| /courses/[course]/[lesson] | O | O | 분기 없음 | Article(+LearningResource)+Breadcrumb | SEO-17 |
| .../[lesson]/all | 제목에 "(한 페이지로 보기)" | 탭 보기 주소로 모음 | 색인 허용(canonical 처리) | Article+Breadcrumb | 사이트맵 제외, OK |
| /courses/[course]/complete, /experienced | O | 없음 | noindex,follow | - | 방침 일관 |
| /guides, /guides/[tool], /guides/[tool]/[slug] | O | O | 색인 | Breadcrumb/Article | OK |
| /prompts, /prompts/[slug] | O | O | 색인 | O | OK |
| /skills, /mcp (+[slug]) | O | O | 색인 | ItemList / 항목 Breadcrumb+SoftwareSourceCode | 항목별 OG 이미지 |
| /connectors | O | O | 색인 | 별도 확인 못 함 | |
| /glossary | O | O | 색인 | O | SEO-13 |
| /news | O | O | 색인 | 없음 | SEO-06, 07, 12 |
| /news/[week] | O | O | 색인 | 없음 | SEO-06 |
| /news/[week]/[id] | O | O | 색인 | Article | Breadcrumb 없음 |
| /board | O | /board 고정 | 색인(시드 포함) | 없음 | SEO-01, 02, 04, 18 |
| /board/[id] | O | O | 색인(시드 포함) | 없음 | SEO-01, 03, 15 |
| /board/write | O | O | noindex | - | SEO-11 |
| /login, /signup | O | O | noindex,nofollow | - | SEO-10, 11 |
| /me | O | 없음 | noindex,nofollow | - | OK |
| /search | O | 없음 | noindex,follow | - | robots.txt로 안 막아 noindex 읽힘(robots.ts:4 주석) OK |
| /contact, /privacy, /terms | O | O | 색인 | 없음 | contact만 OG 누락(SEO-10) |
| /dev/ui | O | - | noindex,nofollow + 운영 notFound(dev/ui/page.tsx:168) | - | OK, robots.txt도 Disallow |

## 4. 항목별 확인 결과 (이상 없음 포함)
- 404/상태코드: 동적 라우트 대부분 `ensureStatic = "navigation"` + `notFound()`로 첫 응답부터 404. `/board/<id>`만 DB 의존이라 proxy에서 404 재작성(proxy.ts:5-9 주석). not-found 화면은 noindex(not-found.tsx:14-18).
- 리다이렉트: next.config.ts:50-53은 합쳐진 코스의 옛 주소를 308로 이동(buildMergedRedirects). 연쇄·루프 여부는 merged-redirects.ts(80줄) 미정독 — 추정상 문제 없음. 보안 헤더는 있으나 `X-Robots-Tag` 전역 헤더는 없음(정상).
- sitemap: 포함 = 홈·코스·진단·코스·강의·가이드(그룹 포함)·프롬프트·커넥터·MCP/스킬(항목 포함)·뉴스(목록·주차·기사)·용어·약관류·문의. 제외 = 검색·로그인·가입·내 학습·/all·/complete·/experienced·dev. 과다 포함 없음. 누락 = 게시판(SEO-02). priority·changeFrequency는 Google이 무시하므로 무해. lastModified 형식은 YYYY-MM-DD(허용).
- robots.txt: sitemap 위치 `absoluteUrl("/sitemap.xml")`(robots.ts:22) 정상(SEO-05 조건부). Cache-Control은 next.config.ts:99-100.
- llms.txt: 코스·가이드·프롬프트·뉴스·카탈로그 포함, 게시판 없음(SEO-02). `urls.ts` 주석은 "사이트맵과 llms.txt가 같이 쓰는 목록"이라 하나 llms.txt 라우트는 별도 조립 — 두 목록이 어긋날 수 있음(예: /courses/diagnostic·강의 상세가 llms.txt에 별도 규칙). 
- OG 이미지: 루트 `opengraph-image.tsx`(1200x630) + 스킬·MCP 항목별. 가이드·프롬프트·뉴스·강의는 공용 이미지.
- h1: 각 페이지 컴포넌트에 h1 1개씩(Hero, CourseHero, LessonHeader, NewsDetailHeader, PostHeader, BoardHead 등) — 컴포넌트 구조상 중복 징후 없음(추정). news 목록은 NewsListHero가 h1, 본문은 h2(news/page.tsx:31).
- 이미지 alt: 장식 이미지는 `alt=""`(ImageMedia.tsx:14, not-found.tsx), 콘텐츠 이미지는 `alt={alt}` 전달(ZoomImage.tsx:75, Figure.tsx). 뉴스 ImageMedia가 `alt=""`로 고정 — 기사 이미지가 정보성이면 대체 텍스트 필요(추정, news/media 쪽은 현재 작업 파일이라 확인만).
- 내부 링크: 헤더·푸터에 코스·가이드·커넥터·MCP·스킬·게시판·뉴스·프롬프트·검색·문의·약관·개인정보 모두 있음. 고아 후보 = /glossary(SEO-13), 이전 주차 뉴스(SEO-07).
- 제목·설명 길이: 설명 상한 150자 도우미(describe.ts)가 항목 설명에 적용됨. 정적 페이지 설명은 대체로 50~110자. 게시판 상세는 본문 120자 컷(SEO-03). 중복 제목 위험: 강의 `/all` 은 "(한 페이지로 보기)"로 구분됨.

## 5. 시드(seed) 모드 요약 (요청 중점 항목)
1. 시드 여부 판별 위치: `src/lib/supabase/env.ts` `readSupabaseEnv()`가 null → `src/lib/board/repository/index.ts:16`에서 `seedBoardRepository` 선택, `src/lib/board/post-exists.ts:21`·`src/app/board/write/page.tsx:34`도 같은 방식으로 분기.
2. 시드일 때 noindex: 없음. 사이트맵 제외: 해당 없음(게시판 자체가 사이트맵에 없음). 즉 지금은 '사이트맵으로는 안 나가지만 메뉴 링크로 크롤·색인될 수 있는' 상태.
3. 비로그인 크롤러 접근: 목록·상세는 쿠키 없이 읽힘. 실DB 모드도 RLS가 anon select 허용(supabase/migrations/0002_board_core.sql:50, 58-60 — status='visible'). 쓰기만 로그인 필요.
4. 수정 시 한 곳(판별 함수)에서 metadata robots·sitemap·proxy 헤더 3군데에 공통 사용 권장 → 전부 게시판세션 이관 대상.

## 6. 우선순위 제안
1. SEO-01 (시드 noindex) + SEO-05 (운영 도메인 변수 점검) — 배포 전 필수.
2. SEO-02 (사이트맵·llms.txt에 게시판) — 실DB 연결과 함께.
3. SEO-06·10·17 (뉴스 JSON-LD, contact OG, 강의 robots 분기) — 안전하게 바로 수정 가능.
4. 나머지 낮음 항목은 여유 시.
