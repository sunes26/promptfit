# 최신소식 수집 파이프라인 설계안 (초안)

작성일: 2026-12-07 · 상태: 제안(구현 전) · 대상: `/news` 주간 AI 뉴스레터

> 전제: ai.trend.kr 같은 계정이 소식을 어떻게 모으는지는 공개되어 있지 않다. 이 문서는 그 계정의 방식을 복제한 것이 아니라, 게시물 표기에서 읽은 단서와 일반적인 큐레이션 패턴을 바탕으로 프롬핏에 맞게 새로 설계한 것이다. 외부 서비스의 약관·요금·쿼터는 구현 직전에 각 공식 문서로 다시 확인한다(아래 "확인 필요" 표시).

## 1. 목표와 원칙

- 매주 월요일 발행, 소식 8~10개. 대상 독자는 비개발자 실무자(프롬핏 학습자).
- 사람이 시작하고 끝낸다: 후보 수집·점수화는 자동, **선정·재서술·발행은 에디터**.
- 원문은 공개 채널의 공식 출처를 우선한다. 모든 소식에 출처 URL과 크레딧을 남긴다.
- 이미지·영상은 남의 것을 긁어 오지 않는다(6장).

## 2. 전체 흐름

```
[수집기들] → candidates(원본 후보) → [정규화·중복 제거] → [점수화] → 상위 ~25 → [에디터 선정 9개]
                                                                              ↓
                                          [LLM 초안: 제목·부제·불릿 3·본문] → [에디터 검수·수정] → [발행(/news 콘텐츠)]
```

주간 일정(예): 토~금 수집(기간 `토 00:00 ~ 금 23:59`) → 금 오후 점수화 → 금~일 에디터 작업 → 월 08:00 발행. 발행 문구의 `Period`는 이 기간을 그대로 쓴다(예: 2026.11.28 ~ 2026.12.04).

## 3. 수집원과 수집 방법

| 구분 | 수집원 | 방법 | 비고 |
|---|---|---|---|
| 공식 발표 | Anthropic·OpenAI·Google DeepMind·Meta·Microsoft·Hugging Face 블로그/뉴스룸 | RSS/Atom 우선, 없으면 sitemap의 lastmod 변경 감지 | 확인 필요: 곳마다 RSS 제공 여부가 다름 |
| 영상 | 위 회사 공식 YouTube 채널, 주요 AI 컨퍼런스 | YouTube Data API(업로드 재생목록 조회) | 쿼터 내 소량 |
| 코드 | GitHub 신규·급상승 저장소 | GitHub Search API (`created:>기간 시작 sort:stars`) | 공식 API만 사용, 트렌딩 페이지 스크래핑 안 함 |
| 논문 | arXiv `cs.AI`·`cs.CL`·`cs.LG` | arXiv API | 비개발자용으로는 점수에서 감점(논문→소식화는 에디터 선택) |
| 커뮤니티 | Hacker News | 공개 API(Firebase/Algolia) | 점수·댓글 수가 신호 |
| 제품 | Product Hunt AI 카테고리 | 공식 API | 확인 필요: 약관·쿼터 |
| 화제성(X) | 업계 핵심 인물·공식 계정 목록 | 두 가지 중 택일 — (a) 공식 X API(유료 플랜, 확인 필요), (b) 에디터가 링크를 수동 제출 | MVP는 (b) |
| 크리에이터 콘텐츠 | 인스타·YouTube AI 크리에이터 작품 | 에디터 수동 제출 + 원작자 허락 | 자동 수집 대상 아님 |
| 수동 제출 | 에디터·운영자가 URL 입력 | 어드민 폼 | 모든 경로의 안전망 |

수집기 공통 규칙: 공식 API·RSS만 쓴다, robots.txt와 약관을 따른다, 요청 간격과 쿼터를 지킨다, 실패는 로그로 남기고 다음 주기에 재시도한다.

## 4. 데이터 모델 (Supabase 기준 제안)

프로젝트에 이미 Supabase 클라이언트가 있다(`src/lib/supabase/*`). 서버 전용 키로만 쓰기, 공개 페이지는 발행본만 읽는다.

```
news_sources     id, name, kind(official|video|code|paper|community|product|social|manual),
                 url, tier(1~3), fetch_method, enabled
news_candidates  id, source_id, url(정규화), url_hash(unique), title, summary_raw, author,
                 published_at, collected_at, metrics(jsonb: stars/points/comments/likes),
                 week_key('2026-W49'), language, status(new|scored|shortlisted|picked|rejected)
news_scores      candidate_id, engagement, recency, source_tier, cross_mentions,
                 llm_relevance, llm_novelty, llm_credibility, total, rationale
news_items       id, week_key, no(1~9), media_type(neural-graph|benchmark-chart|mcp-diagram|video|text),
                 read_time, source_name, source_url, license_note, title, subtitle,
                 bullets(text[3]), body(text[]), status(draft|review|published),
                 editor, candidate_ids(uuid[])
news_issues      week_key, period_start, period_end, published_at, headline, description,
                 lead_item_no, status
```

`news_items`의 필드는 화면 데이터와 1:1이다(제목·부제·불릿 3·본문·미디어 종류·읽는 시간·출처). 현재 구현 세션의 콘텐츠 스키마와 이름을 맞추고, 정식 DB 연동 전에는 같은 모양의 JSON 파일로 시작한다.

## 5. 정규화·중복 제거·점수화

1. **정규화**: URL의 추적 파라미터 제거, 리다이렉트 해석, `url_hash`로 완전 중복 제거.
2. **의미 중복 묶기**: 제목+요약 임베딩 유사도로 같은 사건을 한 묶음으로. 묶음에 속한 출처 수가 `cross_mentions`.
3. **규칙 필터**(비용 0): 기간 밖, 반응 지표가 임계값 미만, 광고성 도메인, 언어 미지원은 제외.
4. **점수**(0~100): 

   | 항목 | 가중치(초안) | 내용 |
   |---|---|---|
   | engagement | 20 | 출처별 정규화(HN 점수, 저장소 별 증가량 등) |
   | recency | 10 | 기간 내 최신일수록 가점 |
   | source_tier | 15 | 1등급 공식·대형 매체, 3등급 개인 블로그·홍보 |
   | cross_mentions | 15 | 여러 출처가 같은 사건을 다루면 가점 |
   | llm_relevance | 25 | 비개발자 실무자에게 쓸모 있는가, 바로 따라 해 볼 수 있는가 |
   | llm_novelty·credibility | 15 | 새로운 사실인가, 근거가 공식 자료인가 |

   LLM 판정은 루브릭을 고정한 JSON 응답으로 받고 `rationale`을 저장해 에디터가 이유를 본다. 가중치는 첫 4주 운영 결과로 조정한다.
5. 상위 ~25개를 `shortlisted`로 올려 에디터 화면에 점수·근거·원문 링크와 함께 보여 준다.

## 6. 이미지·영상 정책

- **원문 이미지·영상을 긁어 오지 않는다.** 화면 미디어는 프롬핏이 만든 것으로 쓴다: 현재 디자인의 5종(neural-graph, benchmark-chart, mcp-diagram, video, text)을 코드/SVG로 생성.
- 표지·썸네일: 자체 일러스트 또는 AI 생성 이미지(표기 `Title Image ・ AI 생성 이미지`).
- 영상: 공식 YouTube의 **임베드**만 사용하고 출처를 표기한다.
- 회사 공식 이미지는 프레스킷의 사용 조건을 확인한 경우에만, 출처와 함께 사용한다. 조건이 불명확하면 쓰지 않는다. `news_items.license_note`에 근거를 적는다.
- 크리에이터 작품은 원작자 허락을 받은 경우에만 소개한다.

## 7. 에디터 작업과 LLM 초안

- LLM은 **초안 보조**만: 제목 3안, 부제 1문장, 핵심 불릿 3개, 본문 2문단. 원문 밖 사실을 만들지 않도록 원문 발췌만 입력으로 준다.
- 에디터는 초안을 사실 대조·문장 수정·미디어 종류 선택 후 `review → published`로 넘긴다. 사실 대조 체크박스(원문 확인, 숫자 확인, 출처 표기)가 모두 켜져야 발행 버튼이 활성화되게 한다.
- 크레딧 블록 형식: `Editor ・ 이름`, `Period ・ 기간`, `Source ・ 출처`.

## 8. 구현 구성 제안

- 수집기: 소스별 작은 모듈(`scripts/news/collectors/*.ts`) + 공통 인터페이스 `collect(period): Candidate[]`.
- 실행: GitHub Actions 또는 Vercel Cron으로 일 1회 수집, 금요일 점수화.
- 어드민: `/admin/news` (인증 필요): 후보 목록·점수·근거, 수동 URL 제출, 선정·편집·발행.
- 비밀키: 서버 환경변수만 사용, 저장소에 두지 않는다. 쓰기 권한은 서버 라우트로 제한.
- 테스트: 수집기는 녹화된 응답 픽스처로 단위 테스트, 점수 함수는 순수 함수로 테스트, 발행 플로우는 e2e.

## 9. 단계별 로드맵

1. **MVP(수동+최소 자동)**: 수동 URL 제출 + 공식 블로그 RSS + Hacker News + GitHub Search + YouTube. 점수는 규칙만. 어드민 없이 JSON 파일로 발행.
2. **점수화**: 임베딩 중복 묶기 + LLM 루브릭 + 후보 목록 화면.
3. **어드민·발행 플로우**: DB 연동, 사실 대조 체크, 예약 발행.
4. **확장**: X 신호(공식 API 또는 큐레이션 목록), 구독 메일 발송, 지난 주차 아카이브.

## 10. 위험과 확인할 것

- 저작권: 6장 정책을 지키고, 의심되면 링크와 자체 설명만 쓴다.
- 약관·요금: X API, Reddit, Product Hunt는 구현 직전에 공식 문서로 이용 조건과 비용을 다시 확인한다.
- 오보: LLM 초안은 원문 발췌에 묶고, 숫자·인용은 에디터가 원문과 대조한다.
- 쏠림: 영어권 화제 위주로 치우칠 수 있다. 한국 관련 소식 1~2개를 의도적으로 넣는 규칙을 둔다.
- 운영 부하: 주 9개 규모에서는 에디터 1인 기준 하루 1~2시간을 목표로, 후보 화면이 이 시간을 줄이는지 4주 뒤 측정한다.
