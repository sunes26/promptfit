# 프롬핏 GEO(생성형 AI 검색 노출) 정적 점검

점검 방식: 코드 정적 읽기만 했습니다(next build/dev 미실행, 저장소 수정 없음). 기준은 claude-seo:seo-geo 체크리스트입니다. 이 스킬은 Google 공식 입장("AI 검색 최적화도 결국 SEO")을 우선하고, llms.txt는 인용을 올리는 수단으로 보지 않습니다(참고용). 외부 URL은 열지 않았습니다. 라인 번호는 점검 시점의 파일 기준입니다.

## 잘 되어 있는 점 (유지)
- 본문이 서버 렌더링됩니다. 강의 탭은 `LessonView`("use client")가 열린 탭 하나만 그리는 구조가 아닙니다. 서버가 만든 `panels`를 받아 `LessonTabs`가 모든 패널을 DOM에 두고 비활성은 `hidden`만 겁니다(`LessonTabs.tsx:19,117`). `ensureStatic`/`instant=false`로 첫 HTML에 본문이 들어오게 해 두었습니다(`courses/[course]/[lesson]/page.tsx:27-34`).
- JSON-LD가 Article(+LearningResource)·Course(hasPart, timeRequired, 무료 Offer)·BreadcrumbList·DefinedTermSet·ItemList·SoftwareSourceCode로 폭넓게 적용돼 있고, `dateModified`가 실제 확인일(lastVerified)입니다. `<` 이스케이프도 되어 있습니다(`jsonld.tsx:10`).
- `robots.ts`가 AI 검색 봇 6종을 명시 허용하고, 봇별 그룹이 `*` 그룹을 대체하는 규칙을 알고 `disallow`를 반복했습니다(`robots.ts:15-24`).
- 사이트맵과 llms.txt가 /news(주차·항목)를 이미 포함합니다. `<time dateTime>`이 강의·가이드·프롬프트·카탈로그 헤더에 있습니다.
- 정책 페이지(/contact /privacy /terms)가 푸터에 연결되어 있고 사이트맵에 포함됩니다.

## 지적 사항

심각도: 높음 = 노출·신뢰에 직접 영향, 중 = 개선 효과 뚜렷, 낮음 = 다듬기. "안전 수정"은 코드 한두 파일의 추가·보정으로 콘텐츠 본문을 건드리지 않는 수정입니다.

| ID | 심각도 | 위치(파일:줄) | 근거 | 권장 조치 | 안전 수정 가능 여부 |
|---|---|---|---|---|---|
| GEO-01 | 높음 | `src/app/llms.txt/route.ts:37-65` | 섹션이 코스·가이드·템플릿·최신 소식·목록·스킬·MCP입니다. 게시판(/board)은 목록 페이지 표(`LIST_PAGES` 10-16)에도 없고, 운영자·문의·정책 페이지(/contact /privacy /terms)와 /courses/diagnostic도 없습니다. 반면 사이트 메뉴(`site.ts:57`)와 푸터에는 있습니다. | `LIST_PAGES`에 `/board`(질문·프롬프트 공유 게시판, 사용자 작성 글이라 공식 가이드가 아님을 설명에 명시), `/courses/diagnostic`을 넣고, 신뢰 정보용 "## 사이트 정보"(운영 방식·문의·약관·개인정보) 섹션을 추가합니다. 게시글 개별 URL은 넣지 않는 편이 안전합니다(사용자 작성물, 품질 편차). | 가능(llms.txt 보정). 단 /board 설명 문구는 게시판세션과 조율 |
| GEO-02 | 중 | `llms.txt/route.ts:42,49,57-60` | 형식은 llmstxt.org 규격(H1, blockquote, 본문 한 단락, H2 + `- [제목](URL): 설명`)에 맞습니다. 다만 규격에 없는 `###` 하위 제목(`llms-courses.ts:49`)이 있고, 보조 자료를 뜻하는 `## Optional` 섹션이 없어 모델이 컨텍스트가 부족할 때 건너뛸 후보를 구분할 수 없습니다. 뉴스가 전 주차·전 항목(`46-48줄`)이라 파일이 계속 커집니다(항목 수는 미측정, 추정). | 스킬·MCP 항목별 목록과 오래된 뉴스 주차를 `## Optional`로 내립니다. 선택 모듈 `###`는 `- [..]` 줄 앞의 괄호 표기로 바꾸거나 그대로 둡니다(규격 위반이 치명적이지는 않음). 파일이 수십 KB를 넘으면 뉴스는 최신 N주차만 남깁니다. | 가능 |
| GEO-03 | 낮음 | `llms.txt/route.ts:67-72` | `Content-Type: text/markdown; charset=utf-8`로 한국어 인코딩은 안전합니다. 일부 파서는 `text/plain`만 기대하는 경우가 있고(추정), 캐시는 `s-maxage=86400`이라 새 주차를 올려도 CDN에 최대 1일 남습니다. 라우트에 동적 API가 없어 빌드 시 정적으로 굳을 가능성이 높으므로 재배포 없이는 갱신되지 않습니다(추정). | 호환성 우선이면 `text/plain; charset=utf-8`로 바꿉니다. 갱신 주기는 재배포 기준이라는 점을 알아 두면 충분합니다. | 가능(낮은 우선순위) |
| GEO-04 | 낮음 | `llms.txt/route.ts` (파일 없음) | `/llms-full.txt`가 없습니다. SEO 스킬 근거로는 llms.txt 자체가 주요 AI 검색의 인용 지렛대가 아니라서, 만들지 않아도 손실이 거의 없습니다. | 만들지 않는 쪽을 권장합니다. 대신 각 페이지 HTML 품질에 투자하세요. 개발자 도구(IDE·에이전트)용 수요가 생기면 가이드 본문만 모은 full 버전을 검토합니다. | 해당 없음(제안) |
| GEO-05 | 낮음 | `src/app/robots.ts:6-13` | 허용 목록은 GPTBot, OAI-SearchBot, ClaudeBot, Claude-User, PerplexityBot, Google-Extended입니다. `ChatGPT-User`, `anthropic-ai`, `CCBot`, `Applebot-Extended`, `Bytespider`, `cohere-ai`, `Meta-ExternalAgent`는 명시가 없어 `*` 규칙(전체 허용)이 적용되고, `Yeti`(네이버)·`Daumoa`(다음)·`Bingbot`도 같은 이유로 허용 상태입니다. 즉 정책은 "전부 허용"인데, 명시한 6종과 명시하지 않은 종류 사이의 의도(학습은 막고 검색만 허용하려는 건지)가 코드에서 읽히지 않습니다. | 결정이 필요합니다. 학습 수집 차단이 목표라면 `CCBot`, `Bytespider`, `anthropic-ai` 등을 `disallow: "/"`로 추가하고, 아니라면 `ChatGPT-User`, `Applebot-Extended`, `Yeti`, `Daumoa`를 허용 목록에 명시해 의도를 문서화합니다. 한국어 검색은 Yeti·Daumoa 차단이 없으니 현상 유지로 충분합니다. | 가능(방침 결정 후). 방침은 운영자 판단 |
| GEO-06 | 중 | `src/app/page.tsx:38-47`, `jsonld.tsx:14-25` | Organization이 홈에만 있고 `sameAs`, `contactPoint`, `@id`가 없습니다. 각 페이지의 Article `author`·`publisher`가 이름·URL만 가진 인라인 사본이라 서로 같은 엔티티로 묶이지 않습니다. 홈 Organization의 `logo`는 문자열이고, Article 쪽은 ImageObject라 표기도 다릅니다. | `@id`(예: `{SITE.url}/#organization`)를 가진 Organization 단일 정의를 `jsonld.tsx`로 옮기고 WebSite·Article이 `{"@id": ...}`로 참조하게 합니다. 실제로 운영 중인 채널(YouTube, GitHub, 네이버 블로그 등)이 있으면 `sameAs`에, 문의 메일이 설정되면 `contactPoint`에 넣습니다. 없는 채널은 만들어 넣지 마세요. | 가능(필드 추가). `sameAs` 값은 운영자 제공 필요 |
| GEO-07 | 중 | `jsonld.tsx:101-125` | Article이 모두 `author: Organization`이라 사람 저자·검토자 신호가 없습니다. 뉴스·가이드·강의 모두 같은 구조입니다. 한국어 Google·AI 검색의 E-E-A-T 평가에서 사람(또는 편집팀)의 실재가 약합니다. | 편집팀을 Organization 그대로 두되 `reviewedBy`/`editor`나 "직접 실행해 확인한 날짜" 정책을 설명하는 `/about` 링크를 `publishingPrinciples`에 넣습니다. 실명 저자를 둘지는 운영자 결정입니다. | 가능(필드 추가). 실명·약력은 운영자 제공 |
| GEO-08 | 높음 | `src/app/` 전체(`about` 없음), `contact/page.tsx:36,57`, `privacy`·`terms` | "누가 운영하고, 어떻게 확인해 쓰는가"를 설명하는 /about(운영 원칙) 페이지가 없습니다. 개인정보·약관 페이지에서 운영자·사업자·책임자 키워드가 검색되지 않았습니다(정책 본문을 정독하지는 않아 추정). 문의 메일은 환경변수 `NEXT_PUBLIC_CONTACT_EMAIL`이 비면 "준비 중" 문구만 나옵니다. 운영 배포에서 값이 설정돼 있는지는 .env를 보지 않아 확인하지 못했습니다. | 운영 주체, 콘텐츠 작성·검증 방식("직접 실행해 확인한 날짜"), 정정 요청 경로, 광고 운영 여부를 담은 /about 신설을 권장합니다. 운영 배포에서 문의 메일이 비어 있지 않은지 확인하세요. | 큰 변경(콘텐츠·법무 성격). 코드 골격만 안전 수정 가능, 문구는 운영자 확인 필요 |
| GEO-09 | 중 | `src/app/news/page.tsx`, `news/[week]/page.tsx`, `news/[week]/[id]/page.tsx:72-81` | 뉴스 목록·주차 페이지에는 `JsonLd`가 없고(grep 확인), 상세에도 BreadcrumbList가 없습니다. 상세 Article은 `@type: Article`이며 `dateModified`와 `datePublished`가 둘 다 `week.publishedAt`(주 단위 발행일)입니다. 뉴스 항목이 가진 `source`·`sourceUrl`(`news/schema.ts:33-34`)이 JSON-LD에 전혀 전달되지 않습니다. | 상세를 `NewsArticle`로 두고 `isBasedOn`(또는 `citation`)에 `{"@type":"CreativeWork","url":sourceUrl,"publisher":{"@type":"Organization","name":source}}`를 넣습니다. 상세·주차 페이지에 BreadcrumbList, 목록·주차에 `itemListJsonLd`를 추가합니다. `articleJsonLd`에 `type`/`isBasedOn` 옵션을 더하는 방식이 좋습니다. | 가능(JSON-LD 필드 추가). 뉴스 데이터 자체는 수정하지 않음 |
| GEO-10 | 중 | `components/news/detail/NewsDetailHeader.tsx:26-29` | 출처와 발행일이 화면에는 보이지만 평문입니다. `<time dateTime>`이 없어 기계가 날짜를 구조적으로 읽기 어렵습니다. 같은 사이트의 가이드·강의는 `<time dateTime>`을 쓰므로 뉴스만 빠졌습니다. 출처 링크는 `target=_blank rel="noopener noreferrer"`입니다. | `formatPublishedDate(week.publishedAt)`를 `<time dateTime={week.publishedAt}>`로 감쌉니다. 출처 링크에 `rel`은 그대로 두고 `noopener`만 유지하면 됩니다(`nofollow` 불필요). | 가능(마크업만) |
| GEO-11 | 중 | `src/app/glossary/page.tsx:52-63,74-98` | DefinedTermSet은 있으나 개별 DefinedTerm에 `url`(`/glossary#id`), `inDefinedTermSet`, `termCode`가 없고 설명은 본문 전체(`t.body`)입니다. 화면은 `<dl><dt><dd>` 구조(좋음)이며 용어별 `id` 앵커도 있어 URL을 만들 수 있습니다. 용어별 독립 URL·H2가 없어 "X란 무엇인가" 질문에서 용어 페이지로 직접 인용되기는 어렵습니다. | `DefinedTerm`에 `url: absoluteUrl("/glossary#"+t.id)`, `inDefinedTermSet`을 넣습니다. 장기적으로는 용어별 페이지를 검토합니다(큰 변경). | 가능(필드 추가). 용어별 페이지는 큰 변경 |
| GEO-12 | 중 | `content/guides/basics/prompt-basics.mdx:17-19`, `content/courses/beginner/13-hallucination-fact-check.mdx:56-65` | 인용 적합성 구조 평가(샘플 3건). 강점은 도입부가 짧고 비유가 쉬우며, 표(`|`)와 목록, `<mark>` 예시, `lastVerified`가 있습니다. 약점은 (1) H2가 "1. 구체적으로 묻기"처럼 명령형 항목명이라 사용자가 실제로 묻는 질문형("프롬프트를 잘 쓰는 법은?")과 매칭이 약합니다. (2) 첫 문장이 정의("프롬프트는 ~이다")보다 비유로 시작해 AI가 그대로 뽑아 쓰기 어렵습니다. (3) 강의 v2는 `<Today>`가 도입 이야기이고 핵심 정의("환각이란…")는 접히는 `<More><Concept>`(`:61-65`) 안쪽이라 앞 30%에 정답 블록이 약합니다. (4) 외부 출처 링크가 `content/`에서 `.mdx`당 0~2건(grep 결과 mdx 파일 대부분 1~2건)이라 근거 표기가 적습니다. | 큰 개편 없이 가능한 안: 가이드 각 글 맨 위에 `정의/한 줄 답` 블록(40~60단어, 질문형 H2 포함)을 추가하는 규칙을 콘텐츠 가이드에 도입합니다. 사실 주장에는 공식 문서 링크를 붙입니다. 본문 문구는 수정 대상이 아니므로 제안으로만 남깁니다. | 큰 변경(콘텐츠 개편) |
| GEO-13 | 낮음 | `prompts/[slug]/page.tsx:88-95` | 프롬프트 템플릿에 Article만 있고 `HowTo`/`FAQPage`는 어디에도 없습니다(전역 grep 확인). Google은 HowTo 리치 결과를 2023년에 사실상 종료했고 FAQPage는 정부·건강 사이트 중심으로 제한했습니다(스킬 문서도 상업 사이트 FAQ 스키마를 비권장). 따라서 스키마 추가보다 HTML 구조가 중요합니다. 템플릿의 `<time dateTime>`과 `lastVerified`는 있습니다. | HowTo·FAQPage 추가는 권장하지 않습니다(추정: 효과 작고 오용 위험). 대신 템플릿 상세에 `SoftwareApplication`이 아닌 `CreativeWork` + `about`/`keywords` 정도로 충분합니다. | 해당 없음(미추가 권장) |
| GEO-14 | 낮음 | `jsonld.tsx:114` | Article `image`가 모든 페이지에서 공용 `/opengraph-image`입니다. `skills/[slug]`·`mcp/[slug]`에는 개별 OG 이미지가 있는데 JSON-LD는 그 이미지를 쓰지 않습니다. 멀티모달 신호(이미지 연결)가 일반 글에서는 약합니다. | 카탈로그 항목은 자체 OG 이미지 경로를 `image`로 넘기도록 `articleJsonLd`에 `image` 옵션을 추가합니다. | 가능 |
| GEO-15 | 낮음 | `jsonld.tsx:24`, `app/icon.svg` | 발행자 `logo`가 SVG(`/icon.svg`)입니다. Google은 SVG 로고도 허용하지만 일부 검증기·AI 파서는 래스터를 기대합니다(추정). | 192px 이상 PNG 로고를 `public/`에 두고 사용하는 방안을 검토합니다. | 가능(자산 필요) |
| GEO-16 | 중 | `src/app/layout.tsx:25-44` | `metadata.verification`이 없습니다. 네이버 서치어드바이저 소유확인(`naver-site-verification`), 빙(`msvalidate.01`), 구글 서치콘솔 메타 태그를 넣는 자리가 없습니다. GA는 있으나(`GoogleAnalytics`) 이것은 소유 확인이 아닙니다. 이미 DNS·파일 방식으로 확인했다면 불필요합니다(확인 불가). | 제안: 한국어 검색 노출이 목표이면 네이버 서치어드바이저에 사이트와 sitemap.xml을 등록하고 소유확인 값을 환경변수로 받아 `metadata.verification.other`에 넣습니다. 값은 `NEXT_PUBLIC_*` 환경변수로 주입(저장소에 넣지 말 것). | 가능(제안, 값은 운영자 제공) |
| GEO-17 | 중 | `src/lib/site.ts:32,36`, `Footer.tsx:93`, `Breadcrumb.tsx:12` | 브랜드 표기가 흩어져 있습니다. `SITE.nameEn`은 "Promptfit", 푸터 저작권은 "PromptFit", Breadcrumb 주석 예시는 `promptfit.kr`입니다. 엔티티 이름의 대소문자 불일치는 AI가 같은 브랜드로 묶는 데 불리합니다(경미, 추정). 또 `SITE.url`은 `NEXT_PUBLIC_SITE_URL`이 없으면 Vercel 배포 URL로 떨어지므로(`site.ts:19-27`) 운영 도메인 설정 누락 시 canonical·JSON-LD·llms.txt URL이 전부 배포 URL이 됩니다. 운영 값은 .env를 보지 않아 확인 불가. | 영문 표기를 `SITE.nameEn` 하나로 통일하고 푸터가 이를 쓰게 합니다. 운영 배포에서 `NEXT_PUBLIC_SITE_URL`이 정식 도메인인지 점검 항목으로 남깁니다. | 가능(표기 통일), 도메인은 운영 점검 |
| GEO-18 | 중 | `src/app/board/page.tsx:15-21`, `board/[id]/page.tsx:42-55`, `src/lib/seo/urls.ts:34-114`, `src/proxy.ts:10` | 게시판 목록·상세는 색인 가능(robots 메타 없음, 쓰기 페이지만 `noindex`)이고 canonical·OG는 있으나 사이트맵(`urls.ts`)에 없고 JSON-LD가 없습니다. 사용자 작성 글이라 공식 가이드와 같은 신뢰도가 아닌데 AI가 인용할 경우 오답이 사이트 이름으로 퍼질 위험이 있습니다(추정). | 방침 결정: (a) 색인 허용이면 상세에 `DiscussionForumPosting` JSON-LD(작성자 익명 처리, `dateModified`, 댓글 수)와 사이트맵 포함, (b) 품질이 안정되기 전까지는 상세에 `robots: { index: false }`. 어느 쪽이든 게시판 소유 파일입니다. | 게시판세션 이관 |
| GEO-19 | 낮음 | `src/app/sitemap.ts`, `urls.ts:50-113` | 사이트맵은 동적 URL을 `lastVerified`·`publishedAt`로 만들고 /search·/all·탭은 제외합니다(좋음). 다만 `/privacy`·`/terms`·`/contact`의 `lastModified`가 상수 `LEGAL_DATE = "2026-10-01"`로 고정(`:18`)이라 정책 개정 시 코드 수정이 필요합니다. 홈의 `lastModified`는 모든 콘텐츠 중 최신 날짜입니다(적절). | 정책 페이지의 실제 개정일을 한 곳(상수 파일)에서 관리하도록 합니다. | 가능(낮은 우선순위) |
| GEO-20 | 낮음 | `jsonld.tsx:101-125`, `components/ui/Breadcrumb.tsx:63-68` | `Breadcrumb` 컴포넌트는 `baseUrl`을 주면 자체 BreadcrumbList를 출력하는 두 번째 경로입니다. 현재 호출처(`glossary` 등)는 `baseUrl` 없이 쓰고 `JsonLd`로 따로 넣어서 중복이 없지만, 누가 `baseUrl`을 주면 BreadcrumbList가 이중으로 나갑니다(잠재 위험). | `baseUrl` 옵션을 제거하거나 사용 금지 주석을 남깁니다. | 가능 |

## 개선 제안 요약

### 안전 수정 (코드 몇 줄, 콘텐츠 본문 불변)
1. llms.txt 보정: /board·/courses/diagnostic·정책 페이지 추가, `## Optional` 도입, 선택적으로 `text/plain`(GEO-01~03). 게시판 설명 문구는 게시판세션과 조율.
2. JSON-LD: Organization `@id`와 참조 구조, `sameAs`/`contactPoint`(값이 있을 때만), 뉴스 `NewsArticle` + `isBasedOn` + BreadcrumbList, 뉴스 목록·주차 `ItemList`, DefinedTerm `url`/`inDefinedTermSet`, Article `image` 옵션(GEO-06, 09, 11, 14).
3. 마크업: 뉴스 헤더 `<time dateTime>`(GEO-10).
4. 브랜드 영문 표기 통일, `Breadcrumb`의 `baseUrl` 이중 출력 경로 제거(GEO-17, 20).
5. 네이버·빙 소유확인 메타 슬롯을 환경변수로 추가(GEO-16, 값은 운영자 제공).

### 큰 변경 (콘텐츠·정책·운영 판단)
1. /about(운영 원칙·검증 방식·정정 경로) 신설과 실제 문의 메일 확인(GEO-08).
2. 가이드·강의에 질문형 H2와 앞부분 정의/한 줄 답 블록, 공식 출처 링크 표기 규칙 도입(GEO-12).
3. AI 크롤러 정책 방침 결정: 검색 허용 + 학습 차단 여부(GEO-05).
4. 용어집 용어별 독립 페이지(GEO-11), 게시판 색인 정책(GEO-18, 게시판세션 이관).

### 측정 한계
- 실제 응답 헤더, 정적/동적 판정, 운영 환경변수(`NEXT_PUBLIC_SITE_URL`, 문의 메일), 뉴스 데이터 규모는 빌드·배포 없이 확인할 수 없어 '추정'으로 표시했습니다.
- 외부 AI 검색의 실제 인용 여부(브랜드 언급, Reddit·YouTube 존재)는 정적 코드로 알 수 없습니다.
