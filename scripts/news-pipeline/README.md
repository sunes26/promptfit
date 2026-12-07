# 최신소식 수집 파이프라인 (1단계 MVP)

설계: `docs/research/news-pipeline-design.md` 9장 1단계. 한 주(토 00:00 ~ 금 23:59 KST)의 AI 소식 후보를 모아 규칙 점수로 상위 N개를 JSON으로 저장한다. 선정·재서술·발행은 에디터 몫이다.

## 사용법

```powershell
# 가장 최근에 끝난 주차를 수집 (월요일에 돌리면 직전 금요일이 속한 주)
pnpm news:collect
# 주차 지정, 상위 개수, 일부 수집기만
pnpm news:collect -- --week 2026-W49 --top 25 --only rss,hackernews
# 네트워크 없이 픽스처로 동작 확인 (결과는 out/YYYY-Www.dryrun.json)
pnpm news:collect -- --week 2026-W49 --dry-run
```

옵션: `--week YYYY-Www`, `--top N`(기본 25), `--only a,b`, `--out <폴더>`, `--dry-run`. 알 수 없는 옵션은 종료코드 2.
결과: `scripts/news-pipeline/out/YYYY-Www.json`(git 무시). 콘솔에 소스별 건수·스킵 사유·상위 10개를 출력한다. 한 수집기가 실패해도 나머지는 계속 돈다.

주차 규칙: 발행 주차 = 기간 종료 금요일이 속한 ISO 주. 예) 2026-W49 = 2026-11-28 ~ 2026-12-04.

## 환경변수

| 이름 | 필요 여부 | 없을 때 |
|---|---|---|
| `GITHUB_TOKEN` | 선택 | 무토큰으로 동작(rate limit 낮음) |
| `YOUTUBE_API_KEY` | YouTube 수집기에 필수 | YouTube만 건너뛰고 사유를 출력 |

키는 코드·저장소에 두지 않고 환경변수로만 읽는다. 로그에는 키가 마스킹된다.

## 수집기

| 이름 | 소스 | 비고 |
|---|---|---|
| `manual` | `manual/*.json` | 에디터 수동 제출. 형식은 `manual/example.json.sample` |
| `rss` | `sources.json`의 공식 블로그 RSS/Atom | |
| `hackernews` | Algolia API | AI 키워드 + 점수 50 이상 |
| `github` | GitHub Search API | 기간 내 생성된 AI 저장소, 별 순 |
| `youtube` | YouTube Data API | `collectors/youtube-channels.json`의 공식 채널 업로드 |

## 소스 추가

- **RSS/Atom 블로그**: `sources.json`의 `sources`에 `{name, url, tier, kind:"official", language, enabled, note}`를 추가한다. 공식 피드 URL을 직접 확인한 뒤 `enabled:true`로 하고, 확인 날짜를 `note`에 적는다. 피드가 없으면 스크래핑하지 말고 `enabled:false` 또는 수동 제출을 쓴다.
- **YouTube 채널**: `collectors/youtube-channels.json`에 채널 ID(`UC...`)와 tier를 추가한다.
- **수동 제출**: `manual/`에 `.json`을 둔다(배열 또는 `{items:[...]}`; `url`, `title` 필수).
- **새 수집기**: `types.ts`의 `Collector`를 구현하고 `collectors/index.ts`의 `createCollectors()`에 추가한다. 네트워크는 반드시 주입된 `deps.http`만 쓴다(테스트에서 픽스처로 교체됨).

## 현재 소스 상태 (2026-12-07 확인)

- 활성: OpenAI News, Google DeepMind, Google AI(The Keyword), Google Research, Meta Engineering, Microsoft Research, Hugging Face, NVIDIA Technical Blog, AWS ML Blog.
- 비활성(공식 피드 없음/죽음): Anthropic News·Engineering(404), Meta AI Blog(HTML 응답), Microsoft AI Blog(410), NVIDIA Blog Deep Learning(갱신 정체). Anthropic 소식은 당분간 수동 제출로 보완한다.

## 점수와 필터 (규칙만)

- 점수 0~100 = engagement 20 + recency 10 + source tier 15를 환산. LLM·임베딩은 2단계.
- 필터: 기간 밖, 반응 임계 미만(community 30, code 50 stars, video 1000 views), 미지원 언어 제외. 공식 tier1·수동 제출은 임계 면제. 임계값은 임시값이니 4주 운영 후 조정한다.

## 약관 확인 필요 (설계안 10장)

구현 직전 공식 문서로 이용 조건·요금을 다시 확인할 것.

- Hacker News(Algolia API) 이용 조건과 요청 빈도.
- GitHub REST API 이용 약관·rate limit(무토큰 시 낮음).
- YouTube Data API 서비스 약관·일일 쿼터, 영상은 임베드만 사용.
- 각 블로그 RSS의 재사용 조건: 제목·링크·짧은 요약 수준만 쓰고 본문·이미지를 가져오지 않는다.
- 2단계 이후: X API, Reddit, Product Hunt는 약관·비용 확인 전까지 수집하지 않는다.

## 테스트

```powershell
pnpm vitest run tests/unit/news-pipeline
```
