# 라우트 지도

모든 경로는 `generateStaticParams`로 미리 만든다(정적). 동적 = 요청 때 만든다.
canonical은 항상 `alternates.canonical`에 상대 경로로 넣는다(`metadataBase` 기준).

| 경로 | 담당 단계 | 정적/동적 | 색인 | 광고 | canonical 규칙 |
| --- | --- | --- | --- | --- | --- |
| `/` | P1 홈 | 정적 | Y | Y (가로 배너 1개) | `/` |
| `/courses` | P4 | 정적 | Y | Y | `/courses` |
| `/courses/[course]` (열린 코스) | P4 | 정적 | Y | Y | 자기 자신. 준비 중 코스는 사이트맵 제외 |
| `/courses/[course]/[slug]` | P4 | 정적 | Y | Y (퀴즈·프롬프트 블록 안은 NoAdsZone) | 자기 자신. `?tab=` 은 무시하고 탭 없는 주소가 canonical |
| `/courses/[course]/all` | P4 | 정적 | N (noindex) | N | 해당 강의 주소 |
| `/guides` | P5 | 정적 | Y | Y | `/guides` |
| `/guides/[tool]` | P5 | 정적 | Y | Y | 자기 자신 |
| `/guides/[tool]/[slug]` | P5 | 정적 | Y | Y | 자기 자신 |
| `/prompts` | P5 | 정적 | Y | Y | `/prompts` |
| `/prompts/[slug]` | P5 | 정적 | Y | Y (프롬프트 블록 안 제외) | 자기 자신 |
| `/search` | P5 | 동적 (클라이언트 `useSearchParams`, Suspense 안) | N | N | 없음. robots Disallow + noindex |
| `/community/**` | P6 (COMMUNITY 스위치) | 동적 | N (스위치 꺼짐 시 404) | N | 자기 자신 |
| `/privacy`, `/terms` | P1 | 정적 | Y | N | 자기 자신 |
| `/contact` | P1 | 정적 | Y | N | `/contact` |
| `/dev/**` | 개발용 | 정적 | N | N | robots Disallow |
| `/api/**` | P4 이후 | 동적 | N | N | robots Disallow |
| `/sitemap.xml` | P1 SEO | 정적 | - | - | 열린 코스·강의·가이드·템플릿·법적 문서 URL만. `lastModified`는 `lastVerified` |
| `/robots.txt` | P1 SEO | 정적 | - | - | AI 크롤러(GPTBot, OAI-SearchBot, ClaudeBot, Claude-User, PerplexityBot, Google-Extended) 허용 |
| `/llms.txt` | P1 SEO | 정적 | - | - | `text/markdown`. 코스·가이드·템플릿 제목, 주소, 한 줄 설명 |
| `/manifest.webmanifest` | P1 SEO | 정적 | - | - | - |
| `/icon.svg`, `/opengraph-image` | P1 SEO | 정적 | - | - | 기본 공유 이미지. 글마다 따로 만들면 해당 세그먼트에 `opengraph-image` 추가 |
| 없는 주소 (`not-found`) | P1 SEO | 정적 | N (noindex) | N | 없음. 요청 주소를 읽지 않는다 |
