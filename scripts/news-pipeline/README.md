# 최신소식 수집 파이프라인 (1단계 MVP, 1-b 점수화)

설계: `docs/research/news-pipeline-design.md` 5장·9장 1-b. 한 주(토 00:00 ~ 금 23:59 KST)의 AI 소식 후보를 모아 묶고, 분류하고, 규칙으로 점수화해 **전체 후보(`candidates`)와 에디터용 후보 목록(`shortlist`)**을 JSON으로 저장한다. 선정·재서술·발행은 에디터 몫이다.

## 사용법

```powershell
# 가장 최근에 끝난 주차를 수집 (월요일에 돌리면 직전 금요일이 속한 주)
pnpm news:collect
# 주차 지정, 후보 목록 카테고리별 상한, 일부 수집기만
pnpm news:collect -- --week 2026-W49 --top 8 --only rss,hackernews
# 직전 발행본과 같은 소식에 -20점(발행본 URL 목록 JSON 배열 파일)
pnpm news:collect -- --week 2026-W50 --prev scripts/news-pipeline/out/published/2026-W49.urls.json
# 네트워크 없이 픽스처로 동작 확인 (결과는 out/YYYY-Www.dryrun.json)
pnpm news:collect -- --week 2026-W49 --dry-run
```

옵션: `--week YYYY-Www`, `--top N`(**후보 목록의 카테고리별 상한**, 기본 8. 전체 후보 저장에는 영향 없음), `--prev <파일>`(직전 발행본 URL의 JSON 배열), `--only a,b`, `--out <폴더>`, `--dry-run`, `--no-image-filter`(이미지 하드 필터 끄기, 디버깅용). 알 수 없는 옵션은 종료코드 2.
결과: `scripts/news-pipeline/out/YYYY-Www.json`(git 무시). 콘솔에 소스별 건수·스킵 사유·경고·후보 목록 상위 15개를 출력한다. 한 수집기가 실패해도 나머지는 계속 돈다.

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

## 결과 JSON

- `candidates`: 묶은 뒤 모든 후보(묶음 대표)를 점수순으로. 각 항목에 `rank`, `candidate`, 분류(`category`, `promoType`, `depth`, `company`, `koreaRelated`), `isNewTech`, `manual`, `signals`(맞은 룰 N1~N5·I1~I4), 묶음 정보(`clusterId`, `clusterSize`, `clusterUrls`, `independentSources`), 합산 반응 `metrics`, `score`.
- `score`: `novelty`, `innovation`(신기술성 0.4 미만이면 절반으로 줄인 값), `relevance`, `crossMentions`, `engagement`(지표가 없으면 `null`), `sourceTrust`, `recency`, `baseTotal`, `penalties`(종류·점수·사유), `synergyBonus`, `total`(0~100 정수), `rationale`(한 줄).
- `shortlist`: 5.7의 후보 목록. 점수 `minScore`(35, 초안) 이상이거나 수동 제출·신기술 표지인 후보 중 카테고리별 상위 `perCategory`건 + 수동 제출 전부 + 신기술 전부(중복 제거). `category`가 `unknown`인 후보는 `group: "unknown"`(미분류) 묶음으로 같은 규칙을 따른다.
- `warnings`: 수동 제출 0건이면 경고(설계안 3.1), 중요 표시인데 이미지가 없는 소식이 있으면 "chrome-mcp 등으로 이미지를 찾아 `imageUrl`에 적어야 함" 경고. 콘솔에도 출력한다.
- `totals`: 수집·중복 제거·필터 통과·묶은 뒤 후보 수·접힌 수·후보 목록 수·수동 제출 수.
- `shortlist[].imageProbe`(`{status, urls, videoUrls?, reason}`, `status`는 `found`/`video-only`/`none`/`error`)와 `needsImageSearch`(중요 표시라 이미지 없이 남김, 또는 영상만 있음), 최상위 `excludedForImage`(`{rank, title, url, reason, detail?}`), `imageFilter`(`on`/`dry-run`/`off`): 아래 "이미지 하드 필터" 참고. 모두 선택 필드라 옛 보고서도 그대로 읽힌다.
- 편성 검사(`compose.ts`의 `checkComposition`)는 선정본 항목 배열을 받아 2.2 기준 위반 목록을 돌려주는 순수 함수다. 경고용이며 수집 CLI는 호출하지 않는다.

## 이미지 하드 필터

**원문에 쓸 만한 이미지가 있어야 후보가 된다.** 직접 그린 차트·일러스트·텍스트 카드는 쓰지 않는다. 후보 목록 단계에서 판단한다(예전에는 선정 뒤 `news:media`에서야 이미지 유무를 알았다).

- **탐지**(`media/probe.ts`, 규칙은 `media/probe-rules.ts`): 후보 목록 입력 후보(점수 하한 이상이거나 수동·신기술)에만, 동시 3건으로 원문 **페이지 HTML만** 받아 `og:image`/`twitter:image`/`image_src` 후보를 뽑는다(이미지 본문은 받지 않는다). robots.txt는 이미지 수집과 같은 보수 원칙(불허·확인 불가는 `error`). 전체 후보를 다 열지 않는다.
  - `status`: `found`(정보성 이미지 후보 1개 이상) / `video-only`(쓸 만한 이미지는 없고 영상 URL이 1개 이상) / `none`(이미지도 영상도 없음, 또는 이미지 후보가 전부 제외 대상) / `error`(페이지를 못 열음: 4xx·5xx·타임아웃·robots 불허. `none`과 구분해 `reason`에 사유). `urls`는 상위 5개.
  - **영상 URL**(`media/extract.ts`의 `extractVideoUrls`): `og:video`·`og:video:url`·`og:video:secure_url`, 영상 확장자(`.mp4`/`.webm`/`.mov`)인 `og:image`/`twitter:image`, `<video src>`, `<source src>`. 상위 5개를 `imageProbe.videoUrls`에 담는다(영상 파일은 받지 않는다).
  - 자동 제외(기계가 판정 가능한 것만): `.svg`, URL에 `favicon`·`logo`·`icon`·`avatar`·`sprite`·`pixel`·`tracking`, `data:` URI, 1x1, 이미지가 아닌 확장자(mp4 등). **제목만 얹은 표지·스톡 사진은 기계가 못 가린다. 에디터가 설계안 7장 체크리스트로 판단한다.**
  - 페이지를 열지 않는 경우: 수동 `imageUrl`(`reason: "manual-imageUrl"`), YouTube(`youtube-thumbnail`), GitHub(`github-social`)는 항상 `found`.
- **필터**(`shortlist.ts`의 `buildShortlistWithImages`, 순수 함수): `none`/`error`는 후보 목록에서 제외하고 `excludedForImage`에 `reason: "no-image"` 또는 `"image-probe-error"`(일시 오류일 수 있으니 에디터가 수동 확인)로 남긴다. 카테고리별 상한은 필터 **뒤에** 적용되어 이미지 없는 후보가 자리를 차지하지 않는다. 탐지 결과가 없는 후보는 보수적으로 남긴다.
- **예외(`important`)**: 수동 제출에 `important: true`면 이미지가 없어도 남기고 `needsImageSearch: true`를 붙인다(경고도 남김).
- **`video-only`(영상만 있음)**: 제외하지 않고 남긴다(중요 표시·수동 여부와 무관). `needsImageSearch: true`와 `imageProbe`(`videoUrls` 포함)를 붙이고 `excludedForImage`에는 넣지 않는다. 처리: 에디터가 **공식 영상의 한 장면을 캡처**해 이미지로 올리고 manual JSON의 `imageUrl`(과 `imageSource`)에 적거나, 다른 이미지를 찾는다. 정책: 한 장면 캡처는 허용하되 출처 표기 필수, 라이선스는 `unverified` -> `approved` 절차 동일, 영상 자체는 재호스팅하지 않고 이미지 한 장만 쓴다. 보고서 경고와 콘솔에 "영상만 있음 N건: 에디터가 영상 한 장면을 캡처해 imageUrl로 쓰거나 다른 이미지를 찾으세요"가 나온다.
- 콘솔 요약: "이미지 없음으로 제외 N건(중요 표시로 유지 M건)"(M은 영상만 있음을 뺀 건수)과 "영상만 있음 N건: ...".
- **이미지 검토 시트**(`image-review.ts`의 `renderImageReview`, 순수 함수): live 수집이고 이미지 필터가 켜져 있으면(`imageFilter: "on"`) CLI가 `<out>/<week>.image-review.html`을 보고서 옆에 저장하고 경로를 출력한다(`--dry-run`·`--no-image-filter`에서는 만들지 않는다). 자체 완결 HTML(인라인 CSS, 스크립트 없음)로, 후보마다 순위·점수·제목·출처·카테고리·뱃지·`imageProbe` 상태와 사유, `imageProbe.urls` 이미지(원본 hotlink, 내려받지 않음), 영상만 있는 후보의 `videoUrls` 링크, 원문 링크를 카드로 보여 주고 끝에 `excludedForImage` 표를 둔다. 모든 텍스트는 HTML 이스케이프하고 `http:`/`https:` URL만 표시한다. 상단에 7.2 판정 기준 한 줄(차트·제품 화면·시연·관련 사진 = OK / 제목 표지·로고·그라데이션·무관한 스톡·공용 템플릿 = NG)이 있다. 에디터는 시트를 브라우저로 열어 후보 이미지를 훑고 7.2 기준으로 통과/탈락을 판정한다.
- `--dry-run`은 네트워크를 쓰지 않는다. 정적 판정(수동 imageUrl·YouTube·GitHub) 외에는 `found` + `reason: "dry-run-skipped"`로 두고 필터로 제외하지 않는다(`imageFilter: "dry-run"`). `--no-image-filter`는 탐지·필터를 모두 건너뛴다(`imageFilter: "off"`).

### 수동 제출 필드(모두 선택)

| 필드 | 설명 |
|---|---|
| `important` | `true`면 에디터 중요 표시. 이미지가 없어도 후보에 남는다 |
| `importantReason` | 왜 중요한가 |
| `imageUrl` | 에디터가 찾아 넣은 이미지(**https만**). `news:media`가 페이지 파싱보다 우선해 받는다. robots 불허·확인 불가면 건너뛰고 summary에 "수동 imageUrl 건너뜀" 사유를 남기며 다른 이미지로 대체하지 않는다 |
| `imageSource` | 이미지 출처 한 줄(예: "회사 보도자료 페이지"). manifest 항목의 `imageSource`로 기록 |

형식이 틀린 항목(https 아닌 `imageUrl`, 타입 오류 등)은 그 항목만 건너뛰고 경고한다. 같은 사건에 접히거나 중복 제거로 밀려도 이 필드들은 대표 후보로 옮겨진다.

### 중요 표시 소식의 이미지 찾기 절차(에디터)

1. 보고서의 `needsImageSearch: true` 항목과 `warnings`를 확인한다.
2. chrome-mcp 또는 내장 브라우저로 원문 페이지, 회사 보도자료, 논문 그림 중 **소식과 직접 관련된 이미지**를 찾는다. 로고, 제목만 있는 표지, 무관한 스톡 사진은 쓰지 않는다.
3. manual JSON의 해당 항목에 `imageUrl`(https)과 `imageSource`를 적는다.
4. `pnpm news:media -- --week YYYY-Www`를 다시 돌려 내려받고, manifest에서 라이선스를 확인해 `approved`로 바꾼다.

## 소스 추가

- **RSS/Atom 블로그**: `sources.json`의 `sources`에 `{name, url, tier, kind:"official", language, enabled, company, note}`를 추가한다. `company`(예: OpenAI, Google)는 같은 회사 편중 감점·편성 검사에 쓰인다. HN·GitHub 후보는 제목·URL로 회사를 추정한다(`rules.json`의 `companies`). 공식 피드 URL을 직접 확인한 뒤 `enabled:true`로 하고, 확인 날짜를 `note`에 적는다. 피드가 없으면 스크래핑하지 말고 `enabled:false` 또는 수동 제출을 쓴다.
- **YouTube 채널**: `collectors/youtube-channels.json`에 채널 ID(`UC...`)와 tier, `company`를 추가한다.
- **수동 제출**: `manual/`에 `.json`을 둔다(배열 또는 `{items:[...]}`; `url`, `title` 필수, `company` 선택, 이미지 관련 선택 필드는 아래 "이미지 하드 필터" 참고).
- **새 수집기**: `types.ts`의 `Collector`를 구현하고 `collectors/index.ts`의 `createCollectors()`에 추가한다. 네트워크는 반드시 주입된 `deps.http`만 쓴다(테스트에서 픽스처로 교체됨).

## 현재 소스 상태 (2026-12-07 확인)

- 활성: OpenAI News, Google DeepMind, Google AI(The Keyword), Google Research, Meta Engineering, Microsoft Research, Hugging Face, NVIDIA Technical Blog, AWS ML Blog.
- 비활성(공식 피드 없음/죽음): Anthropic News·Engineering(404), Meta AI Blog(HTML 응답), Microsoft AI Blog(410), NVIDIA Blog Deep Learning(갱신 정체). Anthropic 소식은 당분간 수동 제출로 보완한다.

## 묶기·분류·점수 (규칙만, 설계안 5장)

패턴은 코드가 아니라 `rules.json`(정규식 문자열, 대소문자 무시)에 있다. 가중치·가점·패턴은 모두 초안이므로 4주 운영 뒤 보정한다.

- **묶기(5.1 1단계)**: 같은 URL, 제목의 "제품명+버전" 키(예: `qwen 4`), 같은 저장소 URL이면 한 묶음. 대표는 출처 등급이 가장 높은 후보이고 나머지는 목록에서 접힌다(`clusterSize`). 반응은 합산, 교차 언급은 독립 출처 수(서로 다른 `source`)로 센다. 커뮤니티 글은 같은 URL의 공식 글과 `dedupeExact`에서 합쳐지지 않고 이 단계에서 묶인다.
- **분류(5.2)**: `classify.ts`. `category`(new-tech/product/tool/tip/case/industry/society/unknown), `promoType`, `depth`, `company`, `koreaRelated`.
- **신호(5.4 (1))**: `signals.ts`. 신기술성 N1 출시 동사 .35 + N2 버전·모델명 .25 + N3 최초성 .15 + N4 실물 .15 + N5 기간 내 생성 저장소 .30(최대 1.0, 요약·고객 사례·의견글·회고형은 x0.3). 혁신성 I1 수치 .30 + I2 공개 범위 .20 + I3 새 범주 .20(N3와 함께일 때) + I4 독립 확인 .30. `isNewTech` = 신기술성 0.5 이상.
- **점수(5.3)**: `score.ts`. 신기술성 25, 혁신성 15, 독자 관련성 20, 교차 언급 15, 반응 10, 출처 신뢰 10, 최신성 5. `base = 100 x Σ(가중치 x 값) / Σ(값이 있는 항목의 가중치)`로 **반응 지표가 없으면 반응 항목을 분모에서 뺀다**. 신기술성·혁신성이 모두 0.6 이상이면 +5. `total = clamp(base + 가점 - 감점, 0, 100)`.
- **감점(5.5)**: 고객 사례 -25, 월간·연간 요약 -10, 행사·채용·제휴 -30, 저수준 개발자 글 -15, 커뮤니티 의견글 -10, 같은 회사 3번째 후보부터 순위당 -5(3번째 -5, 4번째 -10), 지난주 중복 -20(`--prev`를 줄 때만).
- **독자 관련성(5.6)**: 기본 0.3에 키워드 가점(일반 사용자 .4, 업무 장면 .3, 따라 하기 .3, 요금·한도·정책 .3). 저수준 개발자 글은 0.
- **필터**: 기간 밖, 반응 임계 미만(community 30, code 50 stars, video 1000 views), 미지원 언어 제외. 공식 tier1·수동 제출은 임계 면제.
- 구현하지 않은 것: LLM 루브릭, 임베딩 묶기, GitHub 주간 별 증가(`stars_delta`), arXiv·Product Hunt 수집기. 에디터 체크리스트(5.4 (2))는 사람이 한다.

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

## 미디어 수집 (`news:media`)

수집 결과(`out/YYYY-Www.json`)의 후보 목록(`shortlist`, 옛 형식 파일이면 `top`) 항목마다 이미지·영상 정보를 모은다. 항목 수 제한은 없다(`--top N`은 선택적 상한).

```powershell
pnpm news:media -- --week 2026-W49
pnpm news:media -- --week 2026-W49 --dry-run   # 네트워크 없이 픽스처
```

- 이미지: 수동 제출의 `imageUrl`(있으면 최우선, `origin: "manual-image"`), 기사 페이지의 `og:image`/`twitter:image`, GitHub 소셜 이미지, YouTube 썸네일을 내려받아 `out/media/YYYY-Www/`에 저장하고 `manifest.json`에 출처(`credit`, `creditUrl`, 원본 URL, 해시)를 적는다. 후보당 1장.
- 영상: **파일을 내려받지 않는다**(YouTube 약관). 공식 임베드 정보(`videoId`, `embedUrl`)와 썸네일 참조만 기록한다.
- 안전장치: robots.txt 준수, 매직 바이트로 형식 검증(svg 제외), 8MB 상한, 사설 IP·localhost 차단, 후보 단위 실패 격리.
- **출처 표기는 라이선스가 아니다.** 모든 항목은 `licenseStatus: "unverified"`로 저장된다. 에디터가 권리를 확인하고 manifest에서 `"approved"`로 바꾼 것만 발행에 쓴다. 확인 못 하면 `"rejected"` 처리하고 자체 제작 이미지로 대체한다.
- 한계: `isPublicHost`는 DNS 리바인딩을 막지 못한다. RSS enclosure/media:thumbnail은 아직 쓰지 않는다(기사 페이지 메타만 사용).
