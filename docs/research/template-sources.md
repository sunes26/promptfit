# 새 템플릿 45개 — 공개 프롬프트 원본 조사

조사일: 2026-12-11. 템플릿을 17개에서 62개로 늘리기 전에, 새 주제 45개마다 이미 공개된 좋은 프롬프트가 있는지 찾아 정리한 문서예요.

**조사 방식**
- 크롤링은 하지 않았어요. 웹 검색으로 후보를 찾고, 페이지를 하나씩 열어(WebFetch, `gh api` 단건 조회) 직접 읽었어요. 저장소 클론, 여러 페이지 일괄 수집, 사이트맵 순회는 하지 않았어요.
- 로그인, 유료 장벽, 403 응답이 나오는 곳은 건너뛰고 "접근 불가"로 적었어요.
- 분류 묶음 4개(A 메일·업무, B 엑셀·공부, C 개발·이미지영상, D 글쓰기·일상)를 나눠 조사했고, 모두 합쳐 약 130쪽을 읽었어요.
- 프롬프트 원문은 옮기지 않았어요. 구조 요약과 URL만 적었어요.
- 점수는 5점 만점 주관 평가로, 정확성 / 구조 / 입문자 쉬움 / 한국 상황 네 항목의 평균이에요.

## 결론 한눈에

| 구분 | 개수 | 주제 |
|---|---|---|
| 참고할 원본 있음 | **27** | A 7 · B 6 · C 8 · D 6 |
| 쓸 만한 원본 없음 → 직접 설계 | **18** | A 3 · B 5 · C 5 · D 7 |
| 최선 후보의 라이선스가 명시돼 구조를 가져다 써도 되는 것(CC0·MIT·CC BY) | **14** | A: 답장·PPT·주간 보고·우선순위·매뉴얼·고객 응대 / C: 코드 리뷰·테스트·커밋·이미지 생성·로고·영상 장면·사진 보정 / D: 글 다듬기 |

- **그대로 옮겨 쓸 만한 한국어 원본은 사실상 없어요.** 라이선스가 확실한 원본은 대부분 영어(prompts.chat CC0, openai-cookbook MIT, GitHub Docs CC BY 4.0)이거나 검증 안 된 신생 저장소예요(ko-prompt-kit MIT, 별 0개 / korean-humanizer MIT).
- **한국 상황에 맞고 구조가 좋은 자료는 블로그·커뮤니티 글이에요**(promptcorelab, 링커리어, 다나와 DPG). 라이선스 표기가 없으니 구조만 참고하고 문장은 우리가 새로 써야 해요.
- **권장 방식:** 45개 모두 "구조 아이디어 + 우리가 새로 쓴 한국어 문장"으로 만들어요. CC BY 출처(GitHub Docs, Conventional Commits)에서 구조를 가져오면 MDX 하단 출처 주석에 표기해요.
- **Anthropic 프롬프트 라이브러리는 현재 열람이 안 돼요.** Prose polisher, Website wizard 같은 개별 페이지가 모두 "Prompting best practices" 문서로 리다이렉트돼서 공식 후보는 0건이에요. 이 모범사례 문서 자체는 긴 글 "인용 먼저" 패턴의 근거로 썼어요.
- **한국 상황 기준은 프롬프트가 아니라 공공·생활 안내문에 있어요.** 질병관리청 신체활동 기준, 부고 문자 필수 항목, 전입신고 14일, 표시광고 금지 유형 같은 것들이에요. 일상 분류 템플릿에는 이 기준을 변수나 점검 문장으로 직접 넣어야 해요.

## 요약표 (45개)

판정 "원본 있음"은 구조를 참고할 원본이 있다는 뜻이에요. 문장을 그대로 써도 된다는 뜻은 아니에요.

### 메일
| 주제 | 최선 후보 | 라이선스 | 점수 | 판정 |
|---|---|---|---|---|
| 정중한 거절 메일 | https://promptcorelab.com/chatgpt-email-prompts-for-office/ | 명시 없음 | 4.5 | 원본 있음(구조만) |
| 답장 초안(받은 메일 붙여 넣기) | https://github.com/k08200/ko-prompt-kit (src/prompts/business.ts) | MIT | 4.3 | 원본 있음 |
| 일정 조율 메일 | https://adoption.microsoft.com/en-us/copilot/prompt-gallery/ | 명시 없음 | 2.0 | 직접 설계 |
| 요청·부탁 메일 | https://prompts.chat/book/21-business-productivity | CC0 | 2.8 | 직접 설계(구조 힌트만) |
| 감사·후속 연락 메일 | https://academy.openai.com/public/resources/chatgpt-for-any-role | 명시 없음 | 3.0 | 직접 설계 |

### 엑셀·데이터
| 주제 | 최선 후보 | 라이선스 | 점수 | 판정 |
|---|---|---|---|---|
| 엑셀 반복 작업 자동화(매크로·VBA) | https://help.openai.com/pa-in/articles/20001063-chatgpt-for-excel-and-google-sheets | 명시 없음 | 3.3 | 원본 있음(구조·안전 절차만) |
| 표 데이터 정리·중복 찾기 | https://www.thebricks.com/resources/how-to-filter-out-duplicates-in-excel-using-ai | 명시 없음 | 2.5 | 직접 설계 |
| 함수 오류 원인 찾기 | https://help.openai.com/pa-in/articles/20001063-chatgpt-for-excel-and-google-sheets | 명시 없음 | 3.8 | 원본 있음 |
| 데이터 인사이트 3줄 | https://openai.com/academy/data-analysis | 명시 없음 | 4.0 | 원본 있음 |
| 구글 시트 수식 | https://workspace.google.com/intl/en_ph/resources/ai/writing-effective-prompts | 명시 없음 | 2.8 | 직접 설계 |

### 업무
| 주제 | 최선 후보 | 라이선스 | 점수 | 판정 |
|---|---|---|---|---|
| PPT 슬라이드 구성안 | https://prompts.chat/book/21-business-productivity | CC0 | 3.4 | 원본 있음 |
| 업무 일지·주간 보고 | https://prompts.chat/book/21-business-productivity | CC0 | 3.4 | 원본 있음 |
| 할 일 우선순위 | https://prompts.chat/book/21-business-productivity | CC0 | 3.6 | 원본 있음 |
| 매뉴얼·인수인계 문서 | https://prompts.chat/book/21-business-productivity | CC0 | 3.4 | 원본 있음(인수인계는 직접 설계 병행) |
| 고객 응대 답변 | https://github.com/k08200/ko-prompt-kit (src/prompts/customer-service.ts) | MIT | 4.4 | 원본 있음 |

### 공부
| 주제 | 최선 후보 | 라이선스 | 점수 | 판정 |
|---|---|---|---|---|
| 논문·긴 글 핵심 정리(출처 표시) | https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices | 명시 없음 | 4.0 | 원본 있음 |
| 외국어 문장 첨삭 | https://learnprompting.org/blog/ai-prompt-language-learning | 명시 없음(© Learn Prompting) | 3.3 | 원본 있음(구조만) |
| 공부 계획표 | https://academy.openai.com/public/clubs/higher-education-05x4z/resources/prompt-pack-for-students | 명시 없음 | 2.5 | 직접 설계 |
| 노트 정리·암기 카드 | https://forums.ankiweb.net/t/my-3-step-prompt-workflow-for-creating-anki-cards-with-gemini-3/67520 | 명시 없음 | 4.3 | 원본 있음 |
| 영어 단어 예문 | https://learnprompting.org/blog/ai-prompt-language-learning | 명시 없음 | 3.0 | 직접 설계 |
| 발표 연습 질문 | https://uniskills.library.curtin.edu.au/study/presentations/delivering/ | 명시 없음 | 2.5 | 직접 설계 |

### 개발
| 주제 | 최선 후보 | 라이선스 | 점수 | 판정 |
|---|---|---|---|---|
| 처음 만드는 웹페이지(HTML 한 파일) | https://learn.microsoft.com/en-us/training/modules/introduction-vibe-coding/4-create-effective-prompts-github-copilot | 명시 없음 | 3.3 | 직접 설계 |
| 코드 한 줄씩 설명 | https://docs.github.com/en/get-started/exploring-projects-on-github/using-github-copilot-to-explore-projects | CC BY 4.0 | 2.3 | 직접 설계 |
| 코드 리뷰 | https://github.com/f/awesome-chatgpt-prompts ("Code Review Assistant") | CC0 | 3.5 | 원본 있음 |
| 기능 요청을 할 일로 쪼개기 | 위 MS Learn 페이지(쪼개기 원칙) | 명시 없음 | 2.5 | 직접 설계 |
| 테스트 코드 만들기 | https://docs.github.com/en/copilot/tutorials/roll-out-at-scale/drive-downstream-impact/increase-test-coverage | CC BY 4.0(출처 표기) | 3.8 | 원본 있음 |
| 커밋 메시지·PR 설명 | https://www.conventionalcommits.org/en/v1.0.0/ + f/awesome-chatgpt-prompts "Conventional Commit Message Generator" | CC BY 3.0 / CC0 | 4.0 | 커밋은 원본 있음, PR 설명은 직접 설계 |

### 글쓰기·SNS
| 주제 | 최선 후보 | 라이선스 | 점수 | 판정 |
|---|---|---|---|---|
| 인스타그램 캡션·해시태그 | https://promptcorelab.com/chatgpt-marketing-prompts-for-sns/ | 명시 없음 | 4.3 | 원본 있음(구조만) |
| 글 다듬기(맞춤법·말투) | https://github.com/dotoricode/korean-humanizer (PROMPT.short.md) | MIT | 4.3 | 원본 있음 |
| 유튜브 대본 | https://dev.to/huizhudev/building-better-youtube-scripts-a-structured-prompt-for-ai-writing-assistants-3eb6 | 명시 없음 | 3.3 | 원본 있음(구조, 한국화 필요) |
| 상세페이지 문구 | https://kbthink.com/main/asset-management/for-manager/dicon_ceo_content/business_operation/ceo_content_guide_240126.html (작성 가이드, 프롬프트 아님) | 명시 없음 | 3.5 | 직접 설계 |
| 자기소개서 다듬기 | https://community.linkareer.com/employment_data/6002548 | 명시 없음 | 4.5 | 원본 있음(구조만) |
| 뉴스레터 초안 | https://github.com/aj-geddes/useful-ai-prompts (email-newsletter-strategist.md) | MIT | 2.3 | 직접 설계 |

### 일상
| 주제 | 최선 후보 | 라이선스 | 점수 | 판정 |
|---|---|---|---|---|
| 선물 고르기 | (열람에 성공한 후보 없음) | - | - | 직접 설계 |
| 이사·행사 체크리스트 | https://toss.im/tossfeed/article/after-move-checklist (체크리스트, 프롬프트 아님) | 명시 없음 | 4.0 | 직접 설계(체크 항목만 참고) |
| 가계부·절약 | https://github.com/aj-geddes/useful-ai-prompts (personal-budget-optimizer.md) | MIT | 2.8 | 직접 설계 |
| 운동 루틴 | https://health.kdca.go.kr/healthinfo/biz/health/gnrlzHealthInfo/gnrlzHealthInfo/gnrlzHealthInfoView.do?cntnts_sn=6251 (질병관리청 신체활동 기준) + aj-geddes workout-routine-designer | 명시 못 찾음 / MIT | 4.0 | 원본 있음(기준 문서 + 구조) |
| 공문·약관 쉽게 읽기 | https://academy.openai.com/public/resources/ai-at-home-2025-12-03 (Prompt 6) | 명시 없음 | 3.3 | 원본 있음(약함, 한국 기준은 직접 설계) |
| 아이 숙제 설명 | https://tilnote.io/pages/6a5c3a66aa6a6e4fdd71d0d9 (사용 원칙 글, 프롬프트 아님) | 명시 없음 | 3.0 | 직접 설계 |
| 경조사 문자 | https://www.ajd.co.kr/contents/basic-tip/detail/부고_문자_작성법과_상황별_위로_답장_문구_예시_모음-92094 (예절 글) | 명시 없음 | 3.5 | 직접 설계(예절 기준만 참고) |

### 이미지·영상(새 분류)
| 주제 | 최선 후보 | 라이선스 | 점수 | 판정 |
|---|---|---|---|---|
| 이미지 생성 프롬프트 | https://developers.openai.com/cookbook/examples/multimodal/image-gen-models-prompting-guide.md | 저장소 MIT | 4.3 | 원본 있음 |
| 영상 자막 만들기·다듬기 | https://dpg.danawa.com/board/ai/6079647 | 명시 없음 | 3.8 | 원본 있음(체크리스트 구조만) |
| 썸네일 문구 | https://tilnote.io/en/pages/69f32e6483b513f85f2cc66a | 명시 없음 | 3.3 | 직접 설계 |
| 쇼츠 기획안 | https://tilnote.io/en/pages/6afe30638e5acf1fb1e8c40f | 명시 없음 | 3.0 | 직접 설계 |
| 로고·아이콘 아이디어 | 위 OpenAI 이미지 가이드(로고 부분) | 저장소 MIT | 3.8 | 원본 있음(부분) |
| 영상 생성 AI 장면 설명 | https://developers.openai.com/cookbook/examples/sora/sora2_prompting_guide | 저장소 MIT | 4.5 | 원본 있음 |
| 사진 보정 요청 | 위 OpenAI 이미지 가이드(편집: 바꿀 것·유지할 것) | 저장소 MIT | 4.0 | 원본 있음 |

## 라이선스 정리

| 출처 | 라이선스 | 쓰는 법 |
|---|---|---|
| f/awesome-chatgpt-prompts · prompts.chat | 프롬프트 CC0, 코드 MIT | 자유. 다만 대부분 한 문단짜리 영어 역할극이라 구조 힌트 정도 |
| openai/openai-cookbook (이미지·Sora 가이드) | 저장소 MIT | 구조 차용 가능. 페이지 자체엔 표기 없음 → 출처 주석에 저장소 기준이라고 적기 |
| github/docs (Copilot 테스트 튜토리얼 등) | CC BY 4.0 | 출처 표기 필수 |
| Conventional Commits 1.0.0 | CC BY 3.0 | 형식 규칙 인용 시 출처 표기 |
| k08200/ko-prompt-kit, dotoricode/korean-humanizer, aj-geddes/useful-ai-prompts | MIT | 사용 가능하지만 신생 저장소라 품질 검증 안 됨 → 구조만 |
| Mollick "More Useful Things" 학생 프롬프트 | CC BY 4.0 | 이번 주제에 직접 맞는 항목은 없음. 튜터식 대화 구조만 참고 |
| OpenAI 도움말·Academy, Anthropic·Google·Microsoft 문서, 블로그, 커뮤니티 | 명시 없음 또는 권리 유보 | 문장 사용 금지. 구조와 아이디어만 참고 |

## 공통으로 보인 좋은 패턴 (4개 묶음 종합)

1. **입력을 "받은 것"과 "내가 원하는 것"으로 나누기.** 받은 메일·원문·데이터를 붙이는 칸과 내 목적·결론 칸을 따로 둬요(답장, 고객 응대, 자막, 첨삭).
2. **사실은 사용자가, 문장은 AI가.** 날짜·금액·이름·경험은 사용자 칸에서만 가져오고 "없는 사실을 지어내지 말 것"을 적어요(promptcorelab, ko-prompt-kit, korean-humanizer, 자소서).
3. **"바꿀 것 / 그대로 둘 것 / 넣지 말 것" 세 칸.** 이미지 편집, 자막(번호·타임코드 유지), 글 다듬기(의미·고유명사 보존), 엑셀(건드리지 말 열)에서 반복돼요.
4. **결론 먼저, 상대 행동은 1개.** 메일은 첫 문장에 수락·거절·결정을 두고, 상대가 할 일은 하나만, 마지막에 관계 한 줄을 넣어요.
5. **출력 형식을 번호 섹션으로 고정.** "정중하게" 같은 막연한 요청보다 섹션 순서·줄 수·표 열을 지정한 쪽이 결과가 안정적이에요(코드 리뷰 3단, 인사이트 3줄, 자막 SRT 그대로).
6. **큰 변경은 계획 먼저.** VBA, 데이터 정리, 기능 쪼개기는 계획을 먼저 보여 달라고 하고, 삭제 전에는 복사본을 만들게 해요(OpenAI 엑셀 도움말).
7. **근거 인용 먼저(긴 글).** 원문에서 관련 문장을 먼저 뽑고 그걸 근거로 정리하게 해요(Anthropic 긴 문맥 팁). "출처 표시" 템플릿의 핵심이에요.
8. **불확실하면 고치지 말고 목록으로 보고.** 자막의 안 들리는 부분, 코드 리뷰의 확신 없는 지적, 약관의 애매한 조항이 여기에 해당해요.
9. **시각물은 5~8개 칸으로 쪼개기.** 주제·동작·장소·구도·스타일·조명·넣을 글자(따옴표로 정확히)를 칸으로 나눠요. 이미지·영상·로고·썸네일 템플릿의 공통 골격이에요.
10. **범위 밖 선 긋기와 사람 확인.** 의료·세금·투자·법률 판단은 범위 밖이라고 적고, 마지막에 사람이 확인할 항목(날짜, 기한, 숫자, 생성된 코드 실행)을 안내해요.

## 우리 기존 템플릿 형식과 비교한 메모

기준 파일: `content/prompts/apology-email.mdx`. frontmatter(`template` + `variables`) 다음에 본문(언제 쓰나요 / 쓰는 순서 / 결과 예시 / Callout / 출처 주석)이 이어지는 구조예요.

- **이미 우리 형식에 있는 것:** 출력 순서·줄 수 고정, `[ ]` 빈칸이면 지어내지 말기, 먼저 묻기(3개까지), 보여 주기 전 스스로 점검. 조사한 원본 대부분보다 우리 형식이 더 촘촘해요. 공개 원본은 대개 이 중 1~2개만 갖고 있어요.
- **새로 들여올 만한 것:**
  - "그대로 둘 것" 칸(패턴 3): 글 다듬기, 자막, 사진 보정, 엑셀 정리 템플릿에 `keep` 같은 선택 변수로 넣어요.
  - 붙여 넣기용 긴 입력 칸(패턴 1): 답장, 고객 응대, 공문·약관, 논문 정리에 필요해요. 지금 `variables`는 짧은 한 줄 칸 위주라, 여러 줄 입력을 받는 칸 유형이 있는지 구현 쪽에서 확인해야 해요.
  - 근거 인용 먼저(패턴 7): 논문·긴 글, 공문·약관 템플릿의 template 문장에 넣어요.
  - 계획 먼저(패턴 6): VBA, 중복 정리, 기능 쪼개기 템플릿에 넣어요.
  - 시각물 칸 골격(패턴 9): 이미지·영상 분류 7개에 공통으로 써요. 이 분류는 결과물이 이미지·영상 AI에 넣을 프롬프트(대개 영어 권장)라서, "한국어로 칸을 채우면 AI가 영어 프롬프트로 바꿔 주는" 2단 구조를 검토할 만해요.
- **넣지 말 것:** 영어 원본의 긴 역할극 도입부("You are a world-class…"), 근거 없는 효능·최고 표현, 해시태그 30개 같은 과잉 출력.
- **출처 주석 관례:** 기존 템플릿처럼 MDX 하단 `{/* … */}`에 "아이디어만 참고하고 문장은 새로 씀"과 URL을 적어요. CC BY 출처는 저작자와 라이선스명을 함께 적어요.

---

# 주제별 상세

아래는 묶음별 조사 원문이에요(헤더 단계만 한 단계씩 낮췄어요). 각 묶음 끝에 그 묶음의 공통 패턴과 접근 불가 목록이 있어요.


## A. 메일·업무

### 메일

#### 1. 정중한 거절 메일
- 후보 1: [ChatGPT에 정중하게 답장 써달라고 하면 왜 엉뚱한 약속을 할까](https://promptcorelab.com/chatgpt-email-prompts-for-office/) — 블로그(한국어) — 라이선스: 명시 없음
  - 핵심 구조: 입력(받은 메일 + 내 답변 의도 3칸: 되는 것/안 되는 것, 보낼 것과 기한, 관계에 대한 한마디) → 출력 4단 고정(결론 먼저 / 조건·근거 1~2줄 / 상대가 할 일 딱 1개 / 관계 마무리 1줄) → 검수 체크리스트(첫 문장이 결정인가, 날짜·금액·이름이 입력과 일치하고 없는 사실이 추가되지 않았나). 거절 변형은 결론, 한 줄 사유, 대안 1개, 관계 마무리.
  - 점수: 정확성 4 / 구조 5 / 입문자 쉬움 4 / 한국 상황 5 → 평균 4.5
- 후보 2: [prompts.chat Business Productivity 챕터](https://prompts.chat/book/21-business-productivity) — 깃허브 기반 사이트(영어) — 라이선스: CC0 (푸터 표기 확인, 저장소 README도 프롬프트 내용 CC0라고 명시)
  - 핵심 구조: 이메일 초안 템플릿(받는 사람, 목적, 핵심 내용, 톤 → 길이·행동 요청·제목 제약) + 어려운 대화 변형(벤더 제안 거절).
  - 점수: 정확성 3 / 구조 3 / 입문자 쉬움 3 / 한국 상황 2 → 평균 2.8
- 가져올 점: "결론 먼저, 대안 1개, 관계 한 줄", "없는 약속·사실을 넣지 말 것" 검수 항목. 빈칸을 "되는 것/안 되는 것"으로 나눈 것.
- 버릴 점: 후보 2의 일반적인 톤 선택지만 있는 얕은 구조. 후보 1의 문장 그대로는 라이선스 없음이므로 복사 금지.
- 판정: 참고할 원본 있음 (구조 아이디어만)

#### 2. 답장 초안 (받은 메일 붙여 넣기)
- 후보 1: [ko-prompt-kit business/email-reply](https://github.com/k08200/ko-prompt-kit) — 깃허브 — 라이선스: MIT (gh api로 확인, 저장소 LICENSE 있음)
  - 핵심 구조: 시스템(한국 비즈니스 이메일 전문가, 합쇼체, 간결, 인사·마무리 포함, 한국 격식) + 사용자(받은 이메일 / 답변 요지 / 추가 요청) + 예시 입출력 1쌍. 변수명 {{receivedEmail}} 등.
  - 점수: 정확성 4 / 구조 3 / 입문자 쉬움 5 / 한국 상황 5 → 평균 4.3
- 후보 2: [promptcorelab 답장 4단 템플릿](https://promptcorelab.com/chatgpt-email-prompts-for-office/) — 블로그 — 라이선스: 명시 없음
  - 핵심 구조: 위 1번과 동일. 받은 메일 붙여넣기 + 의도 3칸 → 4단 출력.
  - 점수: 4 / 5 / 4 / 5 → 4.5
- 후보 3: [Microsoft Copilot Prompt Gallery "Reply to this email"](https://adoption.microsoft.com/en-us/copilot/prompt-gallery/) — 공식 — 라이선스: 명시 없음
  - 핵심 구조: 메일을 읽고 내 입력이 필요한 곳을 표시한 뒤 질문을 하나씩 물어보는 대화형.
  - 점수: 3 / 3 / 3 / 2 → 2.8
- 가져올 점: 받은 메일 + "내가 하고 싶은 말" 요지를 분리한 입력, 합쇼체/해요체 같은 존댓말 지정, 후보 3의 "빠진 정보는 한 번에 하나씩 되묻기".
- 버릴 점: "전문적으로 써 달라" 수준의 모호한 지시. 후보 1의 시스템 프롬프트는 짧아서 검수 항목이 없음.
- 판정: 참고할 원본 있음 (MIT로 구조·문구 재사용 가능)

#### 3. 일정 조율 메일
- 후보 1: [Microsoft Copilot Prompt Gallery](https://adoption.microsoft.com/en-us/copilot/prompt-gallery/) — 공식 — 라이선스: 명시 없음
  - 핵심 구조: 일정 메일 전용 프롬프트는 없음. 가까운 것은 "여러 사람 캘린더에서 공통 빈 시간 찾기", "회의 준비" 정도로 앱 연동형이라 입문자의 붙여넣기 방식과 다름.
  - 점수: 2 / 2 / 2 / 2 → 2.0
- 후보 2: [Google Workspace 프로젝트 관리 프롬프트](https://workspace.google.com/intl/en_ie/resources/ai/prompts-for-project-management) — 공식 — 라이선스: 명시 없음
  - 핵심 구조: 날짜·장소 자리표시자가 있는 회의 초대 문구 요청(팀 점심 예시), 역할·범위·목표·예산·납기를 주고 일정표(workback schedule)를 요청.
  - 점수: 2 / 2 / 3 / 1 → 2.0
- 가져올 점: 날짜·시간·장소를 자리표시자로 두는 방식 정도.
- 버릴 점: 모두 영어, 일정 후보를 여러 개 제시하고 상대가 고르게 하는 한국 직장 관행을 다루지 않음.
- 판정: 쓸 만한 원본 없음 — 직접 설계

#### 4. 요청·부탁 메일
- 후보 1: [prompts.chat 이메일 초안 + 회의 요청 변형](https://prompts.chat/book/21-business-productivity) — 사이트 — 라이선스: CC0
  - 핵심 구조: 받는 사람/목적/핵심/톤 + 제약(길이, 행동 요청, 제목). 변형으로 meeting request.
  - 점수: 3 / 3 / 3 / 2 → 2.8
- 후보 2: [Microsoft Copilot Prompt Gallery 요청 메일](https://adoption.microsoft.com/en-us/copilot/prompt-gallery/) — 공식 — 라이선스: 명시 없음
  - 핵심 구조: 재무 전망 갱신 요청 메일 등 업무 요청 사례(요지만 확인).
  - 점수: 2 / 2 / 3 / 1 → 2.0
- 참고 시도: 위키독스 "05-1 상황별 비즈니스 이메일"은 요청·거절·사과·독촉 패턴을 다룬다고 검색 요약에 나오나 403으로 열지 못함 (접근 불가).
- 가져올 점: "행동 요청은 한 개, 기한 명시, 제목 줄 요구" 같은 제약.
- 버릴 점: 한국식 부탁의 완충 표현(바쁘시겠지만 등)과 거절 가능성 열어두기가 없음.
- 판정: 쓸 만한 원본 없음 — 직접 설계

#### 5. 감사·후속 연락 메일
- 후보 1: [OpenAI Academy "ChatGPT for any role"](https://academy.openai.com/public/resources/chatgpt-for-any-role) — 공식 — 라이선스: 명시 없음 (이용약관 링크만)
  - 핵심 구조: 표 형식(용도 / 프롬프트 / ChatGPT에서 열기). 회의 후 후속 메일: 주제 자리표시자 + 요약, 담당자, 기한을 포함하라는 구조.
  - 점수: 3 / 3 / 4 / 1 → 2.8
- 후보 2: [Microsoft Copilot Prompt Gallery "Grow client relationships", 웨비나 후속](https://adoption.microsoft.com/en-us/copilot/prompt-gallery/) — 공식 — 라이선스: 명시 없음
  - 핵심 구조: 회의 요약 + 다음 단계 제안 / 참석자 후속 + 다음 세션 초대.
  - 점수: 3 / 3 / 3 / 1 → 2.5
- 후보 3: [Google Workspace 소규모 사업 프롬프트](https://workspace.google.com/intl/en_au/resources/ai/prompts-for-small-business) — 공식 — 라이선스: 명시 없음
  - 핵심 구조: 투자자와 통화 후 감사 메일 + 후속 미팅 요청.
  - 점수: 3 / 2 / 3 / 1 → 2.3
- 가져올 점: 감사 + 회의 요약 + 담당·기한 + 다음 행동 1개라는 구성요소 목록.
- 버릴 점: 모두 영어·서구식 어조이며 한국의 인사말·마무리 관행, 진짜 감사 표현의 구체성(무엇이 도움이 되었는지)을 다루지 않음.
- 판정: 쓸 만한 원본 없음 — 직접 설계 (요소 목록만 참고)

---

### 업무

#### 6. PPT 슬라이드 구성안
- 후보 1: [prompts.chat Presentation Content](https://prompts.chat/book/21-business-productivity) — 사이트 — 라이선스: CC0
  - 핵심 구조: 입력(주제, 청중, 발표 시간, 목표) → 슬라이드마다 제목·핵심 메시지·근거 3개 이내·발표자 노트·시각자료 제안. 전체 흐름은 5단(도입 훅, 문제/기회, 해결, 근거, 행동 촉구).
  - 점수: 정확성 4 / 구조 4 / 입문자 쉬움 4 / 한국 상황 2 → 3.5
- 후보 2: [브런치 "AI, 아니 클로드로 PPT 만들기"](https://brunch.co.kr/@sonteady/103) — 블로그(한국어) — 라이선스: 명시 없음
  - 핵심 구조: 먼저 슬라이드별 개요(제목, 소제목, 본문, 들어갈 데이터·이미지, 구성)를 정리한 뒤 생성. 템플릿은 없고 항목 목록만 제시.
  - 점수: 3 / 2 / 3 / 5 → 3.3
- 후보 3: [Microsoft Copilot Prompt Gallery "Create a slide deck", "Create executive summary"](https://adoption.microsoft.com/en-us/copilot/prompt-gallery/) — 공식 — 라이선스: 명시 없음 (다단계 프롬프트라 앱 연동형)
  - 점수: 3 / 3 / 2 / 2 → 2.5
- 가져올 점: 슬라이드당 "핵심 메시지 1개 + 근거 3개 이내", 발표 시간으로 장수 정하기, 청중 명시. 구성안만 받고 디자인은 분리.
- 버릴 점: 이미지·디자인 지시 혼합, 장수 기준(분당 몇 장) 근거 없음.
- 판정: 참고할 원본 있음 (CC0)

#### 7. 업무 일지·주간 보고
- 후보 1: [prompts.chat Stakeholder Update](https://prompts.chat/book/21-business-productivity) — 사이트 — 라이선스: CC0
  - 핵심 구조: 상태 표시 → 진행 → 다음 목표 → 리스크·막힌 점 → 필요한 결정. 별도 주간 보고 템플릿은 없음.
  - 점수: 4 / 4 / 3 / 2 → 3.3
- 후보 2: [Google Workspace 프로젝트 관리 프롬프트 "status update"](https://workspace.google.com/intl/en_ie/resources/ai/prompts-for-project-management) — 공식 — 라이선스: 명시 없음
  - 핵심 구조: 주간 성과 / 어려웠던 점 / 다음 주 우선순위 3개로 나뉜 재사용 템플릿.
  - 점수: 4 / 4 / 4 / 2 → 3.5
- 후보 3: [promptcorelab 사내 보고 변형](https://promptcorelab.com/chatgpt-email-prompts-for-office/) — 블로그 — 라이선스: 명시 없음
  - 핵심 구조: 결론 먼저 → 핵심 수치·진행 → 필요한 결정 1개 → 다음 일정. 수치는 사용자가 주고 AI는 배열만.
  - 점수: 4 / 4 / 4 / 5 → 4.3 (보고서 본문이 아니라 메일 변형 한 단락 분량)
- 가져올 점: "성과 / 막힘 / 다음 주 우선순위 3개", 수치는 사용자가 입력하고 AI는 정리만 한다는 규칙.
- 버릴 점: 업무 일지(일일 기록)용 구조는 어디에도 없음. 직접 설계 필요.
- 판정: 참고할 원본 있음 (주간 보고만. 일지는 직접 설계)

#### 8. 할 일 우선순위
- 후보 1: [prompts.chat Task Prioritization](https://prompts.chat/book/21-business-productivity) — 사이트 — 라이선스: CC0
  - 핵심 구조: 할 일 목록 입력 → 아이젠하워 매트릭스 4분면 분류 → 실행 순서 → 시간 추정 → 위임·삭제 제안.
  - 점수: 4 / 4 / 4 / 2 → 3.5
- 후보 2: [Microsoft Copilot Prompt Gallery "Follow up on emails", "Create a table style to do list"](https://adoption.microsoft.com/en-us/copilot/prompt-gallery/) — 공식 — 라이선스: 명시 없음
  - 핵심 구조: 2주치 메일을 긴급도 순으로 정리, 메일·Teams에서 표 형태 할 일 만들기. 앱 연동 전제.
  - 점수: 3 / 3 / 2 / 2 → 2.5
- 후보 3: [OpenAI Academy "Document daily priorities"](https://academy.openai.com/public/resources/chatgpt-for-any-role) — 공식 — 라이선스: 명시 없음
  - 점수: 3 / 2 / 4 / 1 → 2.5
- 가져올 점: 긴급·중요 2축 분류, 순서와 시간 추정, "하지 않을 일" 제안.
- 버릴 점: 마감·소요 시간·내 가용 시간 같은 입력 항목이 약함.
- 판정: 참고할 원본 있음 (CC0)

#### 9. 매뉴얼·인수인계 문서
- 후보 1: [prompts.chat Process Documentation / Standard Operating Procedure](https://prompts.chat/book/21-business-productivity) — 사이트 — 라이선스: CC0
  - 핵심 구조: 프로세스 문서(개요, 시작 조건, 담당자별 단계, 판단 지점, 산출물, 시스템, 예외). SOP(목적·범위, 선행조건, 단계, 확인 지점, 문제 해결, 관련 문서, 버전 이력).
  - 점수: 4 / 4 / 3 / 2 → 3.3
- 후보 2: [Microsoft Copilot Prompt Gallery "Organize out of office handover" / "Create handover pack"](https://adoption.microsoft.com/en-us/copilot/prompt-gallery/) — 공식 — 라이선스: 명시 없음
  - 핵심 구조: 진행 중 업무 정리, 핵심 정보 문서화, 팀 정렬. 제목과 설명만 확인했고 앱 연동 다단계라 본문 구조는 확인하지 못함.
  - 점수: 3 / 2 / 2 / 2 → 2.3
- 후보 3: [Google Workspace 일선 관리자 프롬프트](https://workspace.google.com/intl/en_sg/resources/ai/prompts-for-frontline-management) — 공식 — 라이선스: 명시 없음
  - 핵심 구조: 교대 인수인계 시 남은 업무를 팀에 알리는 메일(트래커 문서를 태그). 매뉴얼용은 체크리스트 시트.
  - 점수: 3 / 2 / 3 / 1 → 2.3
- 가져올 점: SOP 항목 틀(목적·범위·선행조건·단계·확인 지점·문제 해결·버전). 인수인계는 "진행 중 / 끝난 일 / 연락처·권한 / 주의할 점" 같은 항목을 우리가 설계.
- 버릴 점: 한국 직장의 인수인계서 관행(후임자, 거래처 연락처, 반복 일정, 계정 인계)은 어디에도 없음.
- 판정: 참고할 원본 있음 (매뉴얼만. 인수인계는 직접 설계)

#### 10. 고객 응대 답변
- 후보 1: [ko-prompt-kit customer-service/complaint-reply, faq-answer](https://github.com/k08200/ko-prompt-kit) — 깃허브 — 라이선스: MIT
  - 핵심 구조: 시스템(회사명, 5원칙: 공감 → 책임 인정 → 구체적 해결책 → 후속 조치 → 감사, "절대 하지 말 것: 고객 탓, 규정 핑계, 빈 사과") + 사용자(고객 문의 / 처리 가능한 해결책). FAQ는 첫 문장에 핵심 답, 번호 단계, 마지막에 추가 안내, 200자 이내, 해요체.
  - 점수: 정확성 4 / 구조 4 / 입문자 쉬움 5 / 한국 상황 5 → 4.5 (저장소는 신생, 별 0개)
- 후보 2: [prompts.chat "Customer Complaint Reply System"](https://github.com/f/prompts.chat) (prompts.csv 항목) — 깃허브 — 라이선스: CC0 (프롬프트 내용)
  - 핵심 구조: 역할(CS 소통 전문가, 불만 진정화) + 변수(고객 불만, 업종, 해결 조치, 톤, 길이). 앞부분 약 400자만 확인.
  - 점수: 3 / 3 / 3 / 2 → 2.8
- 후보 3: [Microsoft Copilot Prompt Gallery "Respond to a customer complaint"](https://adoption.microsoft.com/en-us/copilot/prompt-gallery/) — 공식 — 라이선스: 명시 없음 (다단계, 제목만)
  - 점수: 3 / 2 / 2 / 2 → 2.3
- 가져올 점: 공감 → 책임 → 해결책 → 후속 조치 순서, "하지 말 것" 목록, 우리가 줄 수 있는 해결책을 사용자가 입력하고 AI는 새 약속을 만들지 않게 하기.
- 버릴 점: 쿠폰 같은 보상을 임의로 제안하는 예시 출력(약속 위험). 시스템 프롬프트 방식은 우리 빈칸형 템플릿으로 변환 필요.
- 판정: 참고할 원본 있음 (MIT)

---

### 이 묶음에서 공통으로 보인 좋은 패턴
- 결론(수락·거절·결정)을 첫 문장에 두는 출력 고정. 모호한 "정중하게"보다 출력 섹션을 번호로 지정한 쪽이 엉뚱한 약속이 적다는 관찰 (promptcorelab).
- 사용자가 사실(날짜, 금액, 수치, 해결 가능한 것)을 입력하고 AI는 배열·문장만 맡는다. "없는 사실을 추가하지 말 것"을 명시 (promptcorelab, ko-prompt-kit).
- 입력을 "받은 글"과 "내가 하고 싶은 말"로 분리 (답장, 고객 응대 공통).
- 상대가 해야 할 행동은 정확히 1개, 마지막에 관계 한 줄.
- "하지 말 것" 목록(고객 탓, 규정 핑계, 빈 사과 등)과 짧은 검수 체크리스트를 같이 둠.
- 필요한 정보가 비면 AI가 하나씩 되묻게 하기 (Microsoft "Reply to this email"). 빈칸형 템플릿의 보완 장치로 쓸 만함.

### 접근 불가·확인 못 한 출처
- 위키독스 340843 (프롬프트 템플릿 모음), 384015 (상황별 비즈니스 이메일), 417881 (PPT 구성안): 403
- Google Workspace Prompting Guide 101 영문 PDF: 404 / 한국어 PDF: 텍스트 추출 불가(본문을 읽지 못함) / workspace.google.com/learning/content/gemini-prompt-guide: 내용이 잘려 읽지 못함
- Anthropic 프롬프트 라이브러리: 라이브러리 주소가 모두 프롬프트 엔지니어링 모범 사례 문서로 리다이렉트되어 개별 메일·업무 프롬프트를 찾지 못함
- 조선대 Guide_Book_02.pdf: 연결 끊김(ECONNRESET)
- 인사혁신처 「인공지능 업무 활용 안내서」: 검색 결과에서만 확인했고 PDF 본문은 열지 못함. 공공 자료로 가장 유력하니 사용자가 직접 내려받아 확인할 만함 (mpm.go.kr 자료실)
- Microsoft Copilot Prompt Gallery: 페이지가 약 28만 자로 앞 20만 자까지만 읽음. 프롬프트 본문은 앱 연동·다단계가 많아 구조를 자세히 보지 못함
- 라이선스 확인 방법: prompts.chat은 README(프롬프트 내용 CC0, 코드·사이트 MIT)와 책 챕터 푸터(CC0)로 확인, ko-prompt-kit은 gh api로 MIT 확인. 나머지 블로그·공식 페이지는 라이선스 문구 없음


## B. 엑셀·데이터 / 공부

#### 1. 엑셀 반복 작업 자동화(매크로·VBA)
- 후보 1: [ChatGPT for Excel and Google Sheets (OpenAI 도움말)](https://help.openai.com/pa-in/articles/20001063-chatgpt-for-excel-and-google-sheets) — 공식 — 라이선스: 명시 없음(약관: 워크북 내용 처리, 로그 최대 30일 보관, 수식은 직접 검토하라는 고지)
  - 핵심 구조: 바꿀 탭/바꾸지 않을 탭 지정 → 큰 수정은 "계획 먼저" → 수정 후 변경 요약 요청
  - 점수: 정확성 4 / 구조 4 / 입문자 쉬움 3 / 한국 상황 2 → 3.3
- 후보 2: [GPTers: GPT로 VBA 취합 매크로](https://www.gpters.org/c/automatic/gpt-vba-gpters) — 한국 커뮤니티 — 라이선스: © 2026 GPTers All rights reserved
  - 핵심 구조: 폴더·파일 상황 → 단계별 요구사항(사람에게 설명하듯) → 실행 전 저장, 결과 확인, 오류 시 재요청. 프롬프트 원문은 이미지/외부 링크라 확인 불가.
  - 점수: 3 / 3 / 4 / 5 → 3.8 (단, 원문 미확인이라 신뢰도 감점)
- 후보 3: [똑똑한 테크 노트: 엑셀 AI 활용법](https://smarttechnote.com/chatgpt-excel-formula/) — 블로그 — 라이선스: 명시 없음
  - 핵심 구조: 상황 → 데이터 위치(시트·셀 범위) → 번호 매긴 조건 → 원하는 결과. 영문 함수명만 제시, 수치 일부 출처 불명.
  - 점수: 3 / 4 / 4 / 4 → 3.8
- 가져올 점: 시트 이름·범위·번호 조건 칸, "원본 복사본에서 먼저 실행", ".xlsm으로 저장", "실행 취소 불가" 경고, 계획 먼저 받기.
- 버릴 점: 외부 공유 링크/이미지에 의존한 원문, 정확도 근거 없는 수치, 영문 함수명만 있는 설명(한글판 엑셀 대응 필요).
- 판정: 참고할 원본 있음(구조·안전 절차만). 문장은 직접 작성.

#### 2. 표 데이터 정리·중복 찾기
- 후보 1: [Bricks: Filter out duplicates in Excel using AI](https://www.thebricks.com/resources/how-to-filter-out-duplicates-in-excel-using-ai) — 상업 블로그 — 라이선스: 명시 없음(권리 유보로 보임)
  - 핵심 구조: 중복 기준 열 명시 → 강조/목록/삭제 중 목적 선택 → 삭제 전 복사본·되돌릴 방법
  - 점수: 3 / 3 / 3 / 1 → 2.5 (Copilot 동작을 단정과 추측으로 섞어 서술, 홍보성 문구, 결과 검증 안내 부족)
- 후보 2: OpenAI 도움말(위 1번 후보 1) — 데이터 정리 항목은 "형식 통일, 라벨 불일치 수정, 중복 제거" 정도의 짧은 예시뿐. 점수 3 / 2 / 4 / 2 → 2.8
- 가져올 점: "무엇을 중복으로 볼지 기준 열을 먼저 말하게 하기", "삭제 대신 표시부터", "삭제 전 복사본".
- 버릴 점: AI가 직접 삭제하게 하는 흐름, 제품 동작 단정.
- 판정: 쓸 만한 원본 없음 — 직접 설계. (기준 열 / 첫 항목 유지 여부 / 표시만 vs 삭제 / 건수 확인 요청이 핵심 칸)

#### 3. 함수 오류 원인 찾기
- 후보 1: OpenAI 도움말 [ChatGPT for Excel and Google Sheets](https://help.openai.com/pa-in/articles/20001063-chatgpt-for-excel-and-google-sheets) — 공식 — 라이선스: 명시 없음
  - 핵심 구조: 오류가 난 셀 지정 → 원인 설명 요청 → 해결안 제안 → 적용 전 검토
  - 점수: 4 / 4 / 4 / 2 → 3.5
- 후보 2: [똑똑한 테크 노트](https://smarttechnote.com/chatgpt-excel-formula/) — 블로그 — 라이선스: 명시 없음
  - 핵심 구조: #NAME? / #VALUE! / #N/A 별 해결 흐름, 에러는 같은 대화에 이어서 보내기
  - 점수: 4 / 3 / 5 / 4 → 4.0
- 가져올 점: 셀 주소 + 수식 + 오류 메시지 + 데이터 예시 3줄을 같이 붙이게 하는 입력 칸, "원인 → 고친 수식 → 왜 고쳤는지" 출력 순서.
- 버릴 점: 구버전 미지원 함수(XLOOKUP 등) 전제, 근거 불명 수치.
- 판정: 참고할 원본 있음.

#### 4. 데이터 인사이트 3줄
- 후보 1: [OpenAI Academy: Data analysis](https://openai.com/academy/data-analysis) — 공식 — 라이선스: 명시 없음(© OpenAI)
  - 핵심 구조: 과제(task) → 맥락(데이터 출처·기간) → 기대 출력(우선순위 관찰, 가설 순위 등) → 검증(가정과 수식 보이기, 결측·급등 확인, 상관≠인과, 핵심 숫자 직접 확인)
  - 점수: 4 / 4 / 4 / 3 → 3.8
- 후보 2: [Copilot in Excel tips (Microsoft)](https://support.microsoft.com/excel/copilot/copilot-in-excel-tips) — 공식 — 라이선스: 명시 없음(MS 이용약관)
  - 핵심 구조: 열 이름 명시, 넓게 시작 후 좁히기. 인사이트·오류 예시 프롬프트는 없음.
  - 점수: 3 / 2 / 4 / 2 → 2.8
- 가져올 점: "과제·맥락·기대 출력·검증" 4칸, "근거가 된 숫자를 함께 적게 하기", "상관을 원인으로 단정하지 않게 하기".
- 버릴 점: 특정 제품(업로드·Copilot) 전제 문구.
- 판정: 참고할 원본 있음. 3줄 제한, 줄마다 근거 숫자 병기는 직접 설계.

#### 5. 구글 시트 수식
- 후보 1: [Google Workspace: Writing effective prompts](https://workspace.google.com/intl/en_ph/resources/ai/writing-effective-prompts) — 공식 — 라이선스: 명시 없음(예시는 예시일 뿐 고쳐 쓰라는 고지)
  - 핵심 구조: 페르소나·과제·맥락·형식 4요소. 시트 전용 예시 없음.
  - 점수: 4 / 4 / 4 / 1 → 3.3
- 후보 2: OpenAI 도움말(1번 후보 1) — 시트 범위 지정·수식 설명·오류 수정은 엑셀과 동일하게 적용. 점수 4 / 3 / 3 / 2 → 3.0
- 가져올 점: 4요소 틀(칸 구성에 참고), "수식 + 한 줄 설명 + 적용 방법".
- 버릴 점: 역할 중심 일반 예시.
- 판정: 쓸 만한 원본 없음 — 직접 설계. 엑셀 수식 템플릿과 한 세트로 설계하고, 시트 고유 함수(ARRAYFORMULA, QUERY, IMPORTRANGE)와 구분자(쉼표/세미콜론, 한글 로캘)는 직접 정리 필요.

#### 6. 논문·긴 글 핵심 정리(출처 표시)
- 후보 1: [Anthropic Prompting best practices — Long context](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices) — 공식 — 라이선스: 명시 없음(Anthropic 약관). 옛 prompt library 주소(docs.anthropic.com/.../prompt-library/*)는 이 문서로 리다이렉트되어 현재 라이브러리 항목(Excel formula expert 등)은 열람 불가.
  - 핵심 구조: 긴 문서는 위에, 질문은 아래 → 먼저 관련 문장을 그대로 인용하게 하기(quotes 태그) → 그 인용을 근거로 정리(info 태그)
  - 점수: 5 / 4 / 3 / 3 → 3.8
- 후보 2: [OpenAI Academy 학생 프롬프트 팩](https://academy.openai.com/public/clubs/higher-education-05x4z/resources/prompt-pack-for-students) — 공식 — 라이선스: 명시 없음
  - 핵심 구조: "Custom Research Assistant" — 지정한 자료 요약 → 주제별 묶기 → 빈틈 표시. 프롬프트 본문은 열람 범위에서 확인하지 못함(요약 설명만).
  - 점수: 3 / 3 / 4 / 2 → 3.0
- 후보 3: [prompts.chat Article Summary and Comprehension](https://github.com/f/prompts.chat) PROMPTS.md — 깃허브 — 라이선스: 프롬프트 내용은 CC0 (LICENSE 확인)
  - 핵심 구조: 역할 → 핵심 논점 나열 → 자기 말로 요약 → 예시 강조 → 시사점. 출처·근거 표시 없음.
  - 점수: 2 / 3 / 3 / 1 → 2.3
- 가져올 점: "원문 문장 그대로 인용 먼저, 그 다음 정리", "인용 못 찾으면 '찾지 못함'이라고 쓰기", 문서 앞·질문 뒤 배치.
- 버릴 점: 역할극 한 줄 방식, 출처 없는 요약.
- 판정: 참고할 원본 있음. (논문 모를 때 환각 방지 장치가 핵심이라 이 패턴을 중심에 둘 것)

#### 7. 외국어 문장 첨삭
- 후보 1: [Learn Prompting: AI prompts for language learning](https://learnprompting.org/blog/ai-prompt-language-learning) — 블로그 — 라이선스: © 2026 Learn Prompting Company, 재사용 라이선스 명시 없음
  - 핵심 구조: 교사 역할 + 학습자 모국어·수준 → 문장 하나씩 제출 → 단어 사용 자연스러움 확인 → 오류 유형 → 고친 문장 + 짧은 설명
  - 점수: 3 / 4 / 4 / 2 → 3.3
- 후보 2: [GPTers: 영어 공부 프롬프트 정리](https://www.gpters.org/llm-service/post/summary-english-study-prompts) — 한국 커뮤니티 — 라이선스: © 2026 GPTers (전문은 로그인 필요, 요약본만 열람됨)
  - 핵심 구조: 구분자로 감싼 글 → 교정본 → 적용한 규칙별 설명. 어조·독자·읽기 수준 한 항목씩 조정.
  - 점수: 3 / 3 / 4 / 5 → 3.8
- 후보 3: [prompts.chat English Translator and Improver](https://github.com/f/prompts.chat) — 깃허브 — 라이선스: 프롬프트 CC0
  - 핵심 구조: 역할 한 줄, "교정본만 답하고 설명 금지". 학습에는 부적합(설명 없음, 더 문학적으로 바꾸라는 지시는 입문자 문장을 과하게 바꿈).
  - 점수: 2 / 1 / 3 / 1 → 1.8
- 가져올 점: 수준 지정, "고친 이유를 규칙 이름으로 짧게", "원문 의미 유지", 한 번에 소량.
- 버릴 점: 설명 금지 방식, 더 고급스럽게 바꾸기.
- 참고 주의: 위스콘신대 글쓰기센터 블로그(https://dept.writing.wisc.edu/blog/chatgpt-and-wc)는 프롬프트 예시 없이 주의점만 있음(환각, 사람 튜터 병행, 출처 직접 확인). 안내 문구에 참고 가능.
- 판정: 참고할 원본 있음(구조만).

#### 8. 공부 계획표
- 후보 1: [OpenAI Academy 학생 프롬프트 팩 — Adaptive Study Plan Generator](https://academy.openai.com/public/clubs/higher-education-05x4z/resources/prompt-pack-for-students) — 공식 — 라이선스: 명시 없음
  - 핵심 구조: 과목·시험 → 최근 성적과 강의계획서 → 시간 배분, 연습문제, 복습 회차 → 진도에 따라 조정. 본문 확인 못 함, 설명 문구만 확인.
  - 점수: 3 / 3 / 3 / 2 → 2.8
- 후보 2: [prompts.chat Study planner](https://github.com/f/prompts.chat) — 깃허브 — 라이선스: CC0
  - 핵심 구조: 역할 한 단락, 과목·가용 시간·책임·마감 고려. 출력 형식과 질문 없음.
  - 점수: 2 / 1 / 3 / 1 → 1.8
- 후보 3: [OpenAI 교육자 도움말(한국어)](https://help.openai.com/ko-kr/articles/8313929-getting-started-with-chatgpt-as-an-educator) — 공식 — 라이선스: 명시 없음. 공부 계획 프롬프트는 없으나 "한 번에 질문 하나씩 묻고 답을 기다린 뒤 진행"하는 코치 패턴이 있음.
  - 점수: 4 / 4 / 4 / 3 → 3.8 (패턴 참고용, 주제 직접 일치 아님)
- 가져올 점: 목표 날짜·하루 가용 시간·약한 단원 입력, "한 번에 하나씩 묻기" 방식(선택), 계획에 복습·여유일 넣기.
- 버릴 점: 성적 데이터 요구(입문자에게 부담), 건강·정신건강 관여 역할 설정.
- 판정: 쓸 만한 원본 없음 — 직접 설계.

#### 9. 노트 정리·암기 카드
- 후보 1: [AnkiWeb 포럼: 3-step prompt workflow for Anki cards (Gemini)](https://forums.ankiweb.net/t/my-3-step-prompt-workflow-for-creating-anki-cards-with-gemini-3/67520.md) — 커뮤니티 — 라이선스: 명시 없음(포럼 글)
  - 핵심 구조: ①노트를 한 줄 한 사실의 독립 문장으로 쪼개기 → ②빈칸(cloze) 카드로 변환, 답 유일성 점검 → ③품질 감사(답 누설·너무 넓은 빈칸·검색이 나은 잡학 제거, 못 고치면 삭제)
  - 점수: 5 / 5 / 3 / 3 → 4.0
- 후보 2: [Northeastern: Claude Projects 플래시카드](https://learning.northeastern.edu/ai-student-guides-using-ai-powered-flashcards-with-claude-projects/) — 대학 — 라이선스: 명시 없음
  - 핵심 구조: 주제·카드 수·핵심 개념(최대 3개) 칸 → 쉬움·중간·어려움 혼합, 단답·객관식·상황형 섞기, 후속 프롬프트(자주 틀리는 개념, 어려운 변형)
  - 점수: 4 / 4 / 5 / 2 → 3.8
- 후보 3: [prompts.chat Note-Taking assistant](https://github.com/f/prompts.chat) — 깃허브 — 라이선스: CC0
  - 핵심 구조: 강의 노트를 퀴즈 나올 곳 중심으로, 수치·데이터 목록과 예시 목록을 따로. 한 단락이라 단순하지만 쓸 만한 분류 아이디어.
  - 점수: 3 / 2 / 4 / 1 → 2.5
- 가져올 점: 원자적 사실(카드 1장 = 사실 1개), 답 누설 금지, 카드 품질 점검 단계, 난이도·유형 혼합.
- 버릴 점: Anki 전용 cloze 문법(c1, c2), Claude Projects 기능 전제.
- 판정: 참고할 원본 있음. 입문자용으로는 3단계를 "쪼개기 → 카드 만들기 → 점검" 한 프롬프트로 합치는 설계 필요.

#### 10. 영어 단어 예문
- 후보 1: [Learn Prompting](https://learnprompting.org/blog/ai-prompt-language-learning) — 블로그 — 라이선스: 명시 없음
  - 핵심 구조: 교사 역할 + 목표 수준(B1 등) → 표(단어 / 쉬운 뜻 / 예문)
  - 점수: 3 / 3 / 4 / 2 → 3.0
- 후보 2: [GPTers 영어 공부 프롬프트](https://www.gpters.org/llm-service/post/summary-english-study-prompts) — 커뮤니티 — 라이선스: © GPTers
  - 핵심 구조: 단어/주제 자리표시자 → 예문, 동의어·반의어, 구동사, 관용구. 수준 조절은 별도 항목.
  - 점수: 3 / 2 / 4 / 5 → 3.5
- 가져올 점: 수준(CEFR 또는 중학/고교 수준) 지정, 표 출력, 한국어 뜻 병기.
- 버릴 점: 단어 한 개 요청에 그치는 단순함. 정확성 확보 장치(예문의 자연스러움 점검, 혼동 단어 구분)는 원본에 없음.
- 판정: 쓸 만한 원본 없음 — 직접 설계. 구조가 단순해 설계 부담은 작음. 검증 대상: 예문이 실제 쓰임과 맞는지.

#### 11. 발표 연습 질문
- 후보 1: [Curtin UniSkills: Delivering presentations — Managing questions](https://uniskills.library.curtin.edu.au/study/presentations/delivering/) — 대학 — 라이선스: 본문에 명시 없음(푸터에 Copyright·Disclaimer 링크)
  - 핵심 구조: 청중 역할(지루한 학생, 비판적 학생 등) 지정 → 내 주제에 대해 질문하게 하기 → 답을 연습
  - 점수: 3 / 2 / 4 / 1 → 2.5
- 후보 2: [PolyU ELC: GenAI@ELC Q&A Preparation](https://polyu.edu.hk/elc/docdrive/genai_at_elc/GenAI@ELC_Q&A_Preparation.pdf) — 대학 — 라이선스: 명시 없음. 본문은 읽지 못하고 목차만 확인("질문 예측" → "답변 피드백").
  - 점수: 판단 불가(구조만 힌트)
- 후보 3: [prompts.chat Interview Preparation Coach](https://github.com/f/prompts.chat) — 깃허브 — 라이선스: CC0
  - 핵심 구조: 역할 → 직무 자리표시자 → 맞춤 질문, 답변 전략, 태도 팁, 모의 면접. 발표 질의응답과는 맞지 않음.
  - 점수: 2 / 3 / 3 / 1 → 2.3
- 가져올 점: 질문 예측과 답변 피드백 2단계 분리, 청중 유형 선택(교수, 동료, 비판적 청중), 한 번에 질문 하나.
- 버릴 점: 일반 면접 코칭 문구.
- 판정: 쓸 만한 원본 없음 — 직접 설계.

---

### 라이선스 정리 (그대로 쓸 수 있는 것)
- f/prompts.chat: 프롬프트 내용(prompts.csv, PROMPTS.md)은 CC0, 코드는 MIT (LICENSE 파일 확인). 다만 이번 11개 주제에 해당하는 항목은 모두 한 단락 수준이라 품질이 낮아 그대로 쓸 가치는 낮음.
- dair-ai/Prompt-Engineering-Guide: MIT. 요약 예시는 한 문장 수준이라 해당 없음.
- Mollick "More Useful Things" 학생 활동 프롬프트: CC BY 4.0 (이 페이지의 프롬프트에 한함, Ethan·Lilach Mollick 표기 필요, 출력은 틀릴 수 있다는 고지). 이번 11개 주제에 직접 맞는 항목은 없고(퀴즈·공부 계획 없음), 튜터식 3단계(목표·수준 질문 → 힌트로 안내 → 이해 확인 후 마무리)는 8번과 11번의 대화형 설계 참고용.
- 그 외(OpenAI, Anthropic, Microsoft, Google, 블로그, 커뮤니티)는 모두 "명시 없음" 또는 권리 유보. 문장 그대로 쓰지 말고 구조만 참고.
- 리버풀대 템플릿 PDF는 CC BY-NC 4.0 표시가 있으나 본문을 읽지 못했고 비영리 한정이라 사용 불가.

### 이 묶음에서 공통으로 보인 좋은 패턴
- 범위 먼저: "어느 시트/열/문서를 쓰고, 어디는 건드리지 말지"를 명시하게 한다 (OpenAI 도움말, Microsoft 팁).
- 계획 먼저, 실행은 나중: 큰 수정이나 삭제는 계획을 먼저 보여 달라고 한 뒤 진행. 삭제 전 복사본·되돌리기 안내.
- 검증을 출력에 포함: 가정과 수식 보이기, 핵심 숫자 직접 확인, 상관≠인과 (OpenAI Academy). 긴 글은 원문 인용 먼저 (Anthropic).
- 쪼개서 점검하기: 노트 → 원자적 사실 → 카드 → 품질 감사 3단계 (Anki 포럼).
- 한 번에 하나씩 묻는 대화형 구조: 목표·수준을 하나씩 묻고 기다린 뒤 진행 (OpenAI 교육자 도움말, Mollick 튜터).
- 오류는 같은 대화에 이어서: 오류 메시지·셀 주소·예시 데이터 3점 세트를 같이 붙이게 하기 (OpenAI 도움말, 똑똑한 테크 노트).

### 접근 불가 / 확인 못 한 출처
- Anthropic Prompt Library 개별 항목 (Excel formula expert, Google apps scripter, Cite your sources 등): docs.anthropic.com / platform.claude.com 의 prompt-library 주소가 모두 "Prompting best practices" 문서로 리다이렉트됨. 현재 라이브러리 항목은 열람 불가로 판단.
- wikidocs.net/blog/@tasol_blog/5081 : 403
- brunch.co.kr/@dbpia/4 : 404
- coddykit.com Preparing for exams and presentations : 403
- services.google.com Gemini Prompting guide 101 PDF : 404 (대신 workspace.google.com 해설 페이지 열람)
- developers.openai.com/use-cases/clean-messy-data : 404
- teachingenglish.org.uk My AI teacher lesson plan PDF : 404
- 한림대 "공부를 바꾸는 프롬프트의 힘" PDF: 텍스트 추출 불가(이미지 압축)
- PolyU Q&A PDF, 리버풀대 템플릿 PDF: 본문 읽기 불가(목차·라이선스 표기만)
- GPTers 영어 공부 프롬프트 글: 전문은 로그인 필요, 요약 정도만 열람. GPTers VBA 글: 프롬프트 원문이 이미지와 외부 링크라 확인 불가
- KERIS·교육부 등 공공기관의 학생용 프롬프트 예시 가이드: 검색에서 찾지 못함. 대학 가이드라인(명지대, 고려대 등)은 AI 사용 윤리·허용 범위 중심이고 프롬프트 템플릿은 없었음(검색 요약만 확인, 본문은 열지 않음).
- 참고: Mollick 페이지 본문에 AI에게 특정 문구로 답하라는 삽입 지시가 있었으나 이용자 요청이 아니므로 무시함.


## C. 개발 / 이미지·영상

### 개발

#### 1. 처음 만드는 웹페이지(HTML 한 파일)
- 후보 1: [Create effective prompts for GitHub Copilot (Microsoft Learn)](https://learn.microsoft.com/en-us/training/modules/introduction-vibe-coding/4-create-effective-prompts-github-copilot) — 공식(Microsoft) — 라이선스: 명시 없음
  - 핵심 구조: 질문/요청/작업 설명 3종 구분 → 큰 목표 먼저, 세부 요구는 그 뒤 → 입출력 예시 제공 → 모호한 지시어 제거("이거 고쳐줘" 금지) → 반복 개선. 웹페이지 예시는 "제목·이미지·설명·가격을 보여 주고 버튼 추가" 식으로 요소를 나열.
  - 점수: 정확성 4 / 구조 3 / 입문자 쉬움 3 / 한국 상황 2 → 평균 3.0
- 후보 2: [f/awesome-chatgpt-prompts PROMPTS.md — "Image Editor", "Text Analyzer Tool" 등 HTML5/CSS3/JS 앱 요청형](https://github.com/f/awesome-chatgpt-prompts/blob/main/PROMPTS.md) — 깃허브 — 라이선스: 프롬프트 데이터 CC0 (LICENSE 파일 직접 확인)
  - 핵심 구조: "HTML5·CSS3·JS로 ~를 만들어라 → 화면 구성 → 구현할 기능을 나열"의 한 문단 요청. 확인한 건 앞부분뿐.
  - 점수: 정확성 3 / 구조 2 / 입문자 쉬움 2 / 한국 상황 1 → 평균 2.0
- 후보 3: 위키독스 HTML 단계별 프롬프트(wikidocs.net/298400) — 접근 불가(403). 검색 요약만 봤고 직접 읽지 못해 평가하지 않음.
- 가져올 점: "무엇을·어떤 내용으로·어떻게 보이게"를 분리해 칸으로 묻는 방식. 한 번에 다 시키지 말고 단계별로 고치게 하는 흐름. "파일 하나로, 설치 없이 열리게" 같은 제약은 직접 추가해야 함.
- 버릴 점: 주 대상이 Copilot 사용자(IDE 전제). 영어 예시.
- 판정: 쓸 만한 원본 없음 — 직접 설계 (원칙은 MS Learn 참고)

#### 2. 코드 한 줄씩 설명
- 후보 1: [Using GitHub Copilot to explore projects (GitHub Docs)](https://docs.github.com/en/get-started/exploring-projects-on-github/using-github-copilot-to-explore-projects) — 공식 — 라이선스: CC BY 4.0 (github/docs LICENSE 확인)
  - 핵심 구조: 선택한 줄에 대해 "무슨 일을 하는지/개선/수정/테스트"를 한 문장으로 묻는 예시 모음. 설명 깊이는 후속 질문으로 조절하라고만 안내.
  - 점수: 정확성 4 / 구조 1 / 입문자 쉬움 3 / 한국 상황 1 → 평균 2.3
- 후보 2: [Copilot Chat cheat sheet](https://docs.github.com/en/copilot/reference/chat-cheat-sheet) — 공식 — 라이선스: CC BY 4.0
  - 핵심 구조: /explain 같은 슬래시 명령 설명. 프롬프트 템플릿 아님.
  - 점수: 정확성 4 / 구조 1 / 입문자 2 / 한국 1 → 평균 2.0
- 가져올 점: "선택한 부분만 지정", "후속 질문으로 깊이 조절" 개념.
- 버릴 점: 한 줄짜리 요청뿐이라 "비유·용어 풀이·줄 단위 표·모르는 부분 질문 유도" 같은 입문자용 구조가 없음.
- 판정: 쓸 만한 원본 없음 — 직접 설계

#### 3. 코드 리뷰
- 후보 1: [f/awesome-chatgpt-prompts — "Code Review Assistant"](https://github.com/f/awesome-chatgpt-prompts/blob/main/PROMPTS.md) — 깃허브 — 라이선스: 프롬프트 CC0
  - 핵심 구조: 역할 → 할 일 목록(가독성·버그·성능·모범사례) → 규칙(건설적·이유 설명·언어/프레임워크에 맞춤) → 응답 형식 3단(분석 개요 / 구체 피드백 / 개선 제안) → 입력 예시.
  - 점수: 정확성 4 / 구조 4 / 입문자 3 / 한국 상황 2 → 평균 3.3
- 후보 2: 같은 파일의 "Code Review Agent", "Pull Request Review Assistant" — 깃허브 — CC0
  - 핵심 구조: 역할 → 할 일 → 규칙 → ${변수}(언어, 프레임워크, 집중 영역 / git diff, 이슈 설명). 빈칸형 변수 설계가 우리 템플릿과 비슷.
  - 점수: 정확성 3 / 구조 4 / 입문자 3 / 한국 2 → 평균 3.0
- 후보 3: 코드 리뷰 프롬프트(coddy.tech/ko, wikidocs 347449) — 접근 불가(403)
- 가져올 점: 출력 3단 구조, 변수 칸(언어·집중 영역). 검색에서 본 한국어 글의 공통 조언(심각도·위치·문제·영향·수정 제안 순, 개인정보 가리기, AI 지적은 사람이 확인)은 추가 설계 시 반영 가치 있음(단, 이건 검색 요약만 보고 원문은 못 읽음).
- 버릴 점: "10년차 전문가" 식 과장 역할, 심각도 구분 없음, 초보자에게 어려운 용어 가능성.
- 판정: 참고할 원본 있음 (구조만; 심각도·"AI 말도 검증하라" 안내는 직접 추가)

#### 4. 기능 요청을 할 일로 쪼개기
- 후보 1: MS Learn 위 페이지의 "복잡한 작업을 작은 단계로" 원칙 — 공식 — 라이선스: 명시 없음
  - 핵심 구조: 큰 작업을 번호 붙인 순차 프롬프트 4개로 쪼개는 예시(격자 생성 → 단어 찾기 → 합치기 → 출력).
  - 점수: 정확성 4 / 구조 2 / 입문자 3 / 한국 1 → 평균 2.5
- 후보 2: [f/awesome-chatgpt-prompts "Task Decomposition"](https://github.com/f/awesome-chatgpt-prompts/blob/main/PROMPTS.md) — 깃허브 — CC0
  - 핵심 구조: 요구 분석 → 의존성 → 일정 → 에이전트 선택. 멀티 에이전트 오케스트레이션용이라 입문자용이 아님.
  - 점수: 정확성 3 / 구조 3 / 입문자 1 / 한국 1 → 평균 2.0
- 가져올 점: "하위 작업별 입력·출력·완료 기준", "의존 순서" 두 아이디어.
- 버릴 점: 에이전트·병렬화 등 전문 용어.
- 판정: 쓸 만한 원본 없음 — 직접 설계

#### 5. 테스트 코드 만들기
- 후보 1: [Increase test coverage (GitHub Docs)](https://docs.github.com/en/copilot/tutorials/roll-out-at-scale/drive-downstream-impact/increase-test-coverage) — 공식 — 라이선스: CC BY 4.0
  - 핵심 구조: 대상 코드 지정 → 이 코드가 무엇을 하는지 맥락(업무 규칙은 AI가 추측하지 않게 직접 설명) → 엣지 케이스·경계 조건 나열 요청 → 어떤 분기를 테스트할지 묻기. 테스트 프레임워크는 지정하지 않고 주변 코드에서 추론.
  - 점수: 정확성 4 / 구조 4 / 입문자 3 / 한국 상황 2 → 평균 3.3
- 후보 2: [f/awesome-chatgpt-prompts "Unit Tester Assistant"](https://github.com/f/awesome-chatgpt-prompts/blob/main/PROMPTS.md) — CC0 — 두세 줄짜리 "테스트 케이스와 테스트 코드를 답해라". 구조 얕음.
  - 점수: 정확성 3 / 구조 1 / 입문자 2 / 한국 1 → 평균 1.8
- 가져올 점: "업무 규칙을 먼저 알려 주라"(AI가 규칙을 지어내지 못하게), "정상·경계·오류 입력 구분", 케이스 목록 먼저 → 코드 나중.
- 버릴 점: IDE 슬래시 명령 전제. 프레임워크를 지정하지 않으면 입문자가 헷갈릴 수 있으므로 빈칸으로 두는 편이 나음(우리 설계).
- 판정: 참고할 원본 있음

#### 6. 커밋 메시지·PR 설명
- 후보 1: [Conventional Commits 1.0.0](https://www.conventionalcommits.org/en/v1.0.0/) — 공식 스펙 — 라이선스: CC BY 3.0 (페이지에 명시, 저장소는 MIT 확인)
  - 핵심 구조: `type(scope): 설명` + 선택 본문 + 선택 꼬리말, 호환성 깨짐은 `!` 또는 `BREAKING CHANGE:`.
  - 점수: 정확성 5 / 구조 5 / 입문자 3 / 한국 2 → 평균 3.8
- 후보 2: [f/awesome-chatgpt-prompts "Conventional Commit Message Generator"](https://github.com/f/awesome-chatgpt-prompts/blob/main/PROMPTS.md) — CC0
  - 핵심 구조: 역할 → 입력(git diff 또는 변경 설명) → 형식 규정과 type 목록(feat/fix/docs/…) → 범위 표기. 단순판("Commit Message Generator")은 "설명 없이 메시지만"이 유일 규칙.
  - 점수: 정확성 4 / 구조 4 / 입문자 3 / 한국 1 → 평균 3.0
- 후보 3: [Copilot PR 요약 문서](https://docs.github.com/en/copilot/how-tos/copilot-on-github/copilot-for-github-tasks/create-a-pr-summary) — 공식, CC BY 4.0 — 기능 버튼 사용법뿐이라 프롬프트 구조 없음. (설명 칸을 비워 둬야 잘 된다는 사용 팁만 있음)
  - 점수: 정확성 4 / 구조 1 / 입문자 2 / 한국 1 → 평균 2.0
- 가져올 점: type 목록과 형식 규칙은 스펙이 근거라 정확. 입력으로 "변경 내용 설명"을 받는 빈칸. PR 설명은 "무엇을·왜·어떻게 확인하나" 3칸 정도를 직접 설계.
- 버릴 점: "설명 없이 메시지만" 규칙은 입문자가 왜 그런지 배울 수 없음 → 학습용이라면 이유를 한 줄 붙이는 편이 나음. type 이름은 영어 그대로, 한국어 커밋이면 설명은 한글로 쓰는 안내가 필요.
- 판정: 커밋 메시지는 참고할 원본 있음 / PR 설명은 쓸 만한 원본 없음 — 직접 설계

---

### 이미지·영상

#### 7. 이미지 생성 프롬프트
- 후보 1: [GPT Image Generation Models Prompting Guide (OpenAI Cookbook)](https://developers.openai.com/cookbook/examples/multimodal/image-gen-models-prompting-guide.md) — 공식 — 라이선스: openai/openai-cookbook 저장소 MIT(API로 확인). 해당 페이지에는 별도 표기 없음. (페이지가 길어 앞 100,000자까지만 읽음)
  - 핵심 구조: 결과물(대상·용도·구도·비율) → 장면 → 주제와 디테일(재질·조명·매체·프레이밍) → 인물과 동작 → 제약. 글자는 따옴표로 정확히, 위치·서체·횟수 지정, "그 외 글자 없음" 명시. 라벨 달린 구획형 또는 산문 모두 가능.
  - 점수: 정확성 5 / 구조 5 / 입문자 3 / 한국 상황 3(한글 글자 렌더링은 별도 확인 필요) → 평균 4.0
- 후보 2: [Nano Banana prompt guide (Google DeepMind)](https://deepmind.google/models/gemini-image/prompt-guide/) — 공식 — 라이선스: 명시 없음
  - 핵심 구조: 스타일 / 주제 / 배경 / 동작 / 구도 5요소를 하나씩 덧붙이기. 글자는 따옴표, 비율·형식 지정, 여러 안 한꺼번에 요청, 참조 이미지에 이름 붙이기.
  - 점수: 정확성 5 / 구조 5 / 입문자 4 / 한국 3 → 평균 4.3
- 후보 3: [Gemini 이미지 팁(Google 블로그)](https://blog.google/products-and-platforms/products/gemini/image-generation-prompting-tips/) — 공식 — 명시 없음 — 주제·구도·동작·장소·스타일·편집 지시 6요소. 한 번에 하나만 바꾸기. 한계(글자 오타, 비율 미준수)도 안내.
  - 점수: 정확성 5 / 구조 4 / 입문자 5 / 한국 3 → 평균 4.3
- 보조: Adobe Firefly 구조화 프롬프트 튜토리얼(https://www.adobe.com/learn/firefly/web/firefly-designers-structured-prompts) — 라이선스: 명시 없음(Adobe 약관) — 주제·의상·포즈·장소·구도·조명·색보정·렌즈를 칸으로 나누고 한 칸만 고쳐 재생성. 우리 빈칸 템플릿과 가장 닮음.
- 가져올 점: 5~6요소 칸 구조, 글자는 따옴표, 비율·용도 먼저, 한 번에 하나만 수정, "결과를 직접 확인하라"(글자 오타).
- 버릴 점: 특정 모델 이름·품질 옵션(API 파라미터). 모델 버전이 계속 바뀌므로 모델명은 템플릿에 넣지 말 것.
- 판정: 참고할 원본 있음
- 참고: Midjourney Prompt Basics는 접근 불가(403).

#### 8. 영상 자막 만들기·다듬기
- 후보 1: [프리미어 프로 AI 자막 만들기, 처음이라면 어디서 막힐까? (다나와 DPG)](https://dpg.danawa.com/board/ai/6079647) — 블로그/커뮤니티 — 라이선스: 명시 없음
  - 핵심 구조: 언어 설정 → 1차 자막 → SRT 내보내기 → AI 교정(영상 주제·배경 자료 제공, 제품명·규격은 자료 표기대로, 번호와 타임코드 변경 금지, 말한 내용은 바꾸지 않기, 불확실한 곳은 고치지 말고 목록으로 보고, 한 줄 최대 글자 수, 용어 통일, SRT로 출력) → 마지막은 직접 확인.
  - 점수: 정확성 4 / 구조 4 / 입문자 4 / 한국 상황 5 → 평균 4.3 (단, 라이선스 불명이므로 문장은 쓰지 말고 체크리스트 아이디어만)
- 후보 2: [ChatGPT 프롬프트 팁 - 철자, 문법, 띄어쓰기, 가독성 교정 (tilnote)](https://www.tilnote.io/en/pages/642fa5a446b81350e02ca955) — 블로그 — 라이선스: 명시 없음(영어판은 Matt Wolfe 출처 표기)
  - 핵심 구조: 맞춤법·문법·띄어쓰기·가독성 교정 → 결과물 + 수정 사항 요약(불릿) 2부 출력.
  - 점수: 정확성 3 / 구조 3 / 입문자 4 / 한국 5 → 평균 3.8
- 가져올 점: "타임코드·번호 유지", "내용 바꾸지 않고 오타만", "불확실 목록", "수정 요약 같이 받기". 쇼츠용 세로 영상은 글자 수를 짧게 하라는 팁.
- 버릴 점: 프리미어 프로 특정 메뉴 안내(버전 의존). 요약 목적의 자막 정리 글은 교정용으로 맞지 않음.
- 판정: 참고할 원본 있음 (구조만 참고, 문장은 직접 작성)

#### 9. 썸네일 문구
- 후보 1: [클릭을 부르는 패키징: 썸네일, 제목, CTR 최적화 (tilnote)](https://tilnote.io/en/pages/69f32e6483b513f85f2cc66a) — 블로그/전자책 일부 — 라이선스: 명시 없음
  - 핵심 구조: 프롬프트 없음. 원칙만: 한 장에 메시지 하나, 글자는 몇 단어 이내, 제목과 중복 금지(제목이 빠뜨린 한 조각), 표정·톤과 영상 내용 일치, 모바일에서 읽히게, 호기심과 낚시의 구분.
  - 점수: 정확성 3 / 구조 2 / 입문자 4 / 한국 5 → 평균 3.5
- 후보 2: [YouTube 도움말 썸네일](https://support.google.com/youtube/answer/72431) — 공식 — 라이선스: 명시 없음(구글 약관)
  - 핵심 구조: 규격(해상도, 16:9 / 쇼츠 9:16, JPG·PNG, 용량), 커뮤니티 가이드 준수. 글자·대비 조언은 없음.
  - 점수: 정확성 5 / 구조 1 / 입문자 3 / 한국 3 → 평균 3.0
- 가져올 점: 제목과 썸네일 문구의 역할 분리(문구 후보 3개를 제목과 겹치지 않게), 글자 수 제한 칸, 규격 안내.
- 버릴 점: "CTR 폭증" 류 주장, 근거 없는 수치. 낚시 방지는 오히려 템플릿에 경고로 넣을 만함.
- 판정: 쓸 만한 원본 없음 — 직접 설계 (원칙은 위 두 곳 참고)

#### 10. 쇼츠 기획안
- 후보 1: [구글 제미나이로 숏폼 대본 … 프롬프트 5단계 활용법 (tilnote)](https://tilnote.io/en/pages/6afe30638e5acf1fb1e8c40f) — 블로그 — 라이선스: 명시 없음
  - 핵심 구조: 제목은 5단계인데 본문은 3단계. 페르소나·시청자 지정 → 시간대별 템플릿(0~3초 훅 / 문제 / 해결 / 행동 유도), 영상 지시와 내레이션을 표로 분리 → 훅 변형 여러 개로 A/B.
  - 점수: 정확성 2(타임라인이 문서 안에서 서로 다름, "조회수 10배" 근거 없음, 제휴 광고) / 구조 3 / 입문자 4 / 한국 5 → 평균 3.5 → 신뢰도 감안해 3.0으로 하향
- 후보 2: 검색에서 나온 gpters, brunch 글 — 열람 안 함(검색 요약만). 평가 안 함.
- 가져올 점: 훅·본론·행동 유도의 시간 구획, 내레이션과 화면 지시 분리, 훅을 여러 개 받아 비교.
- 버릴 점: 구체 초 단위(문서마다 다름), 효과 주장.
- 판정: 쓸 만한 원본 없음 — 직접 설계

#### 11. 로고·아이콘 아이디어
- 후보 1: OpenAI 이미지 가이드의 로고 부분 (위 7의 후보 1과 같은 페이지) — 공식 — 저장소 MIT
  - 핵심 구조: 브랜드와 마크를 정의하는 형태 설명 → 강한 실루엣·플랫·최소 디테일·넉넉한 여백 → 투명 배경은 PNG로 요청 후 알파 확인.
  - 점수: 정확성 5 / 구조 3 / 입문자 3 / 한국 상황 2 → 평균 3.3
- 후보 2: Google 가이드류 — 로고 언급 거의 없음(DeepMind 가이드에 로고 항목 없음 확인).
- 가져올 점: "작게 봐도 읽히는 단순한 모양", 투명 배경 요청, 여러 안 요청. "아이디어"는 이미지 생성 전에 글로 먼저 컨셉을 받는 2단계로 설계 가능.
- 버릴 점: 브랜드 명칭·상표 문제 안내가 없음 → 직접 추가(실존 로고 모방 금지).
- 판정: 참고할 원본 있음(부분)

#### 12. 영상 생성 AI 장면 설명
- 후보 1: [Sora 2 Prompting Guide (OpenAI Cookbook)](https://developers.openai.com/cookbook/examples/sora/sora2_prompting_guide) — 공식 — 라이선스: 저장소 MIT
  - 핵심 구조: 스타일(선택) → 장면 산문(주제·의상·장소·날씨) → 촬영 칸(카메라 앵글+동작 하나, 렌즈, 조명과 3~5개 대표 색, 분위기) → 동작을 순서 있는 가시적 비트로 → 대사 블록 분리 → 소리(선택). 짧은 클립일수록 지시를 잘 따름. 샷마다 블록, 한 번에 한 가지씩 수정.
  - 점수: 정확성 5 / 구조 5 / 입문자 3 / 한국 3 → 평균 4.0
- 후보 2: [Veo prompt guide (Google Cloud Vertex AI)](https://docs.cloud.google.com/vertex-ai/generative-ai/docs/video/video-gen-prompt-guide) — 공식 — 라이선스: 페이지에 명시 없음
  - 핵심 구조: 주제 / 동작 / 장면 / 카메라 앵글·움직임 / 렌즈 / 스타일·분위기 / 시간 요소 / 소리 / 제외할 요소. 예시는 한 문단 산문.
  - 점수: 정확성 5 / 구조 4 / 입문자 4 / 한국 3 → 평균 4.0
- 보조: Adobe Firefly 영상 프롬프트 도움말, Runway Gen-4 가이드는 접근 불가(403).
- 가져올 점: 한 컷에 한 가지 동작과 한 가지 카메라 움직임, 대사는 따로, 부정 목록. 입문자용으로 "한 장면=한 문장씩 칸 채우기".
- 버릴 점: 모델별 파라미터(길이, 해상도는 API 설정). 모델 이름은 자주 바뀌므로 도구 중립적으로 설계.
- 판정: 참고할 원본 있음

#### 13. 사진 보정 요청(이미지 편집 AI)
- 후보 1: OpenAI 이미지 가이드의 편집 부분 (7의 후보 1과 같은 페이지) — 공식 — 저장소 MIT
  - 핵심 구조: "X만 바꿔라" → "그대로 둘 것" 목록(인물 정체성, 형태, 조명, 앵글, 배경, 라벨) → 제외 사항(글자·로고·워터마크 추가 금지) → 참조 이미지 번호로 역할 부여 → 한 번에 하나씩 수정, 어긋나면 제약 반복. 픽셀 단위로 같아야 하면 원본에 합성.
  - 점수: 정확성 5 / 구조 5 / 입문자 3 / 한국 2 → 평균 3.8
- 후보 2: Google Gemini 팁 (7의 후보 3과 같은 페이지) — 공식 — 한 번에 하나만 바꾸기, 바꿀 요소를 이름으로 지정, 부분 편집.
  - 점수: 정확성 4 / 구조 3 / 입문자 5 / 한국 3 → 평균 3.8
- 후보 3: f/awesome-chatgpt-prompts "Enhance and Beautify Your Photo" — CC0 — 역할+할 일(밝기·피부 보정)+규칙("자연스럽게")+스타일 변수. 얼굴 보정 중심이고 "유지할 것" 목록이 없음.
  - 점수: 정확성 2 / 구조 3 / 입문자 3 / 한국 2 → 평균 2.5
- 가져올 점: "바꿀 것/그대로 둘 것/넣지 말 것" 3칸 구조가 이 주제의 핵심. 과한 보정(피부 뭉개기 등) 방지 문구는 직접 설계.
- 버릴 점: "전문 사진 편집자인 척" 역할극, 일률적 얼굴 보정 유도(타인 사진 동의 안내 필요).
- 판정: 참고할 원본 있음

---

### 이 묶음에서 공통으로 보인 좋은 패턴
- "바꿀 것 / 그대로 둘 것 / 넣지 말 것"을 칸으로 나누기: 이미지 편집, 자막 교정(번호·타임코드 유지), 커밋(형식 고정)에서 반복됨.
- 한 번에 한 가지만 시키고 한 번에 한 가지만 고치기: Gemini·OpenAI·Firefly·Sora·Copilot 모두 같은 조언.
- 시각 요소는 5~8개 칸(주제/동작/장소/구도/스타일/조명 …)으로 쪼개 빈칸화하고, 글자 넣기는 따옴표로 정확히 지정: 이미지·영상 템플릿의 기본 골격으로 바로 쓸 수 있음.
- AI가 지어내지 못하게 근거를 먼저 준다: 업무 규칙(테스트), 제품명·배경 자료(자막), 변경 내용(커밋·PR). 불확실한 곳은 고치지 말고 목록으로 보고하게 하는 장치도 유용.
- 결과를 사람이 확인하는 단계를 템플릿 마지막에 넣기: 글자 오타(이미지), 싱크·오탈자(자막), AI 리뷰 지적 검증(코드 리뷰), 생성된 코드 테스트.
- 출력 형식을 먼저 정해 준다: 코드 리뷰 3단 구조, 자막 SRT 그대로, 수정 요약 같이 받기.

### 접근 불가·열람 못 한 출처
- 접근 불가(403): Midjourney 문서 Prompt Basics, Adobe helpx 영상 프롬프트 도움말, Runway Gen-4 프롬프트 가이드, wikidocs(298400, 347449), coddy.tech/ko 코드 리뷰 프롬프트.
- 리다이렉트로 개별 페이지 확인 불가: Anthropic 프롬프트 라이브러리(docs.claude.com/…/prompt-library/library, website-wizard, git-gud). 세 URL 모두 platform.claude.com의 "Prompting best practices" 문서로 연결되었고 개별 항목(Website wizard, Git gud 등) 내용은 확인하지 못함. 현재 존재 여부 불확실. 해당 문서에서 이 묶음 주제에 바로 쓸 프롬프트는 못 찾음(프론트엔드 디자인 권고만 있음).
- promptingguide.ai/prompts/coding: 열었으나 인덱스(코드 조각·MySQL·TikZ)뿐이라 이 묶음 주제와 무관.
- 미열람(검색 결과로만 존재 확인): Microsoft Copilot Prompt Gallery, Google Cloud Veo 3.1 / Nano Banana 블로그 가이드, Adobe Firefly 프롬프트 가이드 PDF, gpters·brunch 쇼츠 글, 한국 공공·대학 AI 활용 가이드(웹페이지 HTML 주제에서 공공 자료는 검색에서 찾지 못함).
- 한계: 한국 공공·대학 가이드는 이번 묶음 주제(개발·이미지·영상)에서 찾지 못했다. f/awesome-chatgpt-prompts의 PROMPTS.md(약 12MB)는 제목 검색으로 해당 섹션만 읽었고 전체를 훑지는 않았다.


## D. 글쓰기·SNS / 일상

### 주제별 상세

#### 1. 인스타그램 캡션·해시태그
- 후보 1: [ChatGPT에 인스타 캡션 써달라고 하면 왜 뻔한 카피만 나올까](https://promptcorelab.com/chatgpt-marketing-prompts-for-sns/) — 블로그 — 라이선스: 명시 없음(약관 본문 미확인)
  - 핵심 구조: 독자 한 명(하는 일·습관) → 원하는 행동 1개 → 톤 → 반드시 들어갈 사실(상품명·수량·시간) → 출력 형식(첫 줄 후킹/본문 3~4줄/마지막 행동 유도/이모지 개수) → 결과 점검 4항목(독자에게 말 거는지, 행동으로 끝나는지, 수치 일치, 확인 안 된 단정 금지).
  - 점수: 정확성 4 / 구조 4 / 입문자 쉬움 4 / 한국 상황 5 → 평균 4.3
- 후보 2: [ko-prompt-kit writing/marketing-copy](https://github.com/k08200/ko-prompt-kit) — 깃허브(별 0) — 라이선스: MIT
  - 핵심 구조: AIDA 4단계 + 한국 소비자 특성(후기 수, "지금만" 한정성) + 짧게/중간/길게 3버전. 변수 4개(제품·핵심 가치·타겟·채널).
  - 점수: 3 / 3 / 3 / 4 → 평균 3.3
- 가져올 점: "독자 한 명 + 행동 1개" 입력칸, 사실 필드 고정, 결과 점검 체크리스트, 브랜드 말투 예시를 같이 주는 팁.
- 버릴 점: 후보 2의 희소성 문구("지금만", "단 ○명")는 근거 없이 쓰면 표시광고 이슈 소지. 해시태그 전용 구조는 두 후보 모두 확인 못 함(원문에 "응용 가능"이라는 한 줄뿐).
- 판정: 참고할 원본 있음 — 구조만 참고, 문장은 직접 재작성(라이선스 불명).

#### 2. 글 다듬기(맞춤법·말투)
- 후보 1: [korean-humanizer PROMPT.short.md](https://github.com/dotoricode/korean-humanizer) — 깃허브(별 21) — 라이선스: MIT
  - 핵심 구조: "의미는 바꾸지 말고 표현만" 절대 규칙 8개(사실·숫자·고유명사 보존, 없던 경험 추가 금지, 종결어미 톤 유지, 법률·공식 문서는 요청 없으면 손대지 않음) → 우선순위 → 한국어 AI 티 패턴 목록(번역체, 수동태, 과한 강조, 존댓말 혼선 등) → 마지막 검토.
  - 점수: 4.5 / 4.5 / 3 / 5 → 평균 4.3 (입문자에겐 규칙이 다소 많음)
- 후보 2: 국립국어원 어문규범 [korean.go.kr/kornorms](https://korean.go.kr/kornorms/main/main.do) — 공공 — 라이선스: 페이지에 명시 없음(공공누리 표기 못 찾음) — 프롬프트 아님, **참고 기준**(한글 맞춤법 6장+문장부호, 표준어 규정, 외래어 표기법).
- 후보 3: f/awesome-chatgpt-prompts "Proofreader" — 깃허브 — 라이선스: 프롬프트 CC0(README), 코드·사이트 MIT. 구조: "맞춤법·문법·문장부호 오류를 검토하고 교정안 제시" 한 문단(약 265자).
  - 점수: 2 / 1 / 4 / 1 → 평균 2.0 (한 줄 수준)
- 가져올 점: "의미 보존 + 없던 내용 추가 금지"를 명시, 말투(합니다체/해요체) 선택칸, 어디를 고쳤는지 보여 달라는 출력 형식.
- 버릴 점: 후보 1의 "AI 티 제거" 목적 규칙(입문자 템플릿엔 과함). 후보 3은 너무 짧음.
- 판정: 참고할 원본 있음. MIT라 구조·규칙은 출처 표기하고 차용 가능하나, 템플릿 변수 형태로 재구성 필요.

#### 3. 유튜브 대본
- 후보 1: [Building Better YouTube Scripts (DEV)](https://dev.to/huizhudev/building-better-youtube-scripts-a-structured-prompt-for-ai-writing-assistants-3eb6) — 블로그 — 라이선스: 명시 없음("as-is, 교육·실용 목적" 문구와 DEV 약관만)
  - 핵심 구조: 역할 → 영상 정보(제목·길이·유형·시청자·채널 분야) → 콘텐츠 요건(주제·핵심 3~5개·CTA·톤) → 필요한 대본 구조 체크리스트(훅·인트로·본문·전환·참여 유도·결론·엔드스크린) → 출력 형식(타임코드 구간, 제작 노트). 사람이 검토 후 게시하라는 주의 포함.
  - 점수: 4 / 4 / 3 / 2 → 평균 3.3 (영어, 변수가 많음)
- 후보 2: aj-geddes/useful-ai-prompts content-creation/youtube-content-strategist.md — 깃허브(별 403) — 라이선스: MIT. 머리 부분만 읽음: 채널 성장 전략가 역할의 다회차 프롬프트, 메타데이터·"쓰지 말아야 할 때" 섹션 있음. 대본이 아니라 채널 전략용.
  - 점수: 3 / 3 / 2 / 1 → 평균 2.3
- 가져올 점: 훅→본문→CTA 구조, 시청자·길이·톤 입력칸, "사람이 검토" 안내.
- 버릴 점: 알고리즘·수익화 전략, 영어 중심 관행. 한국 맥락(쇼츠 길이, 자막 등)은 없음.
- 판정: 참고할 원본 있음(구조), 한국 상황은 직접 설계.

#### 4. 상세페이지 문구(쇼핑몰)
- 후보 1: [상품 상세페이지 작성 가이드라인(KB 생각)](https://kbthink.com/main/asset-management/for-manager/dicon_ceo_content/business_operation/ceo_content_guide_240126.html) — 금융사 콘텐츠 — 라이선스: 명시 없음 — 프롬프트 아님.
  - 핵심 구조: ① 후킹(타깃 고객 정하고 한 줄 핵심 메시지) ② 고객 문제에 공감 ③ 해결책 제시(이미지·근거·망설임 제거). 마지막에 표시광고 4유형(거짓·과장, 기만, 부당 비교, 비방) 경고, 화장품·식품·건강기능식품 주의.
  - 점수: 4 / 4 / 4 / 2(대상 모호) → 평균 3.5
- 후보 2: [크몽 거짓·과장 표시광고 바로 알기](https://kmong.com/support/expert-center/posts/795) — 플랫폼 가이드 — 라이선스: 명시 없음 — **참고 기준**: 없는 자격·수상, 결과 보장, 이행 못 할 보증, 근거 없는 최상급("국내 1위") 위험. 결과는 가능성으로 표현, 최상급은 근거(출처·날짜·기준) 있을 때만.
- 후보 3: ko-prompt-kit marketing-copy (주제 1과 동일, MIT) — 상세페이지 전용 아님.
- 가져올 점: 3단계 구조와 "금지 표현 점검" 단계. AI 문구에 최상급·보장 표현이 섞이기 쉬우니 검토 체크리스트 포함.
- 버릴 점: 실제 상세페이지용 프롬프트는 못 찾음(검색에서도 없음). 공정위 최종 심사지침 원문은 열지 못함.
- 판정: 쓸 만한 원본 없음 — 직접 설계. 작성 프레임(KB)과 법적 가드(크몽)는 참고 기준으로.

#### 5. 자기소개서 다듬기
- 후보 1: [자소서 첨삭 체크리스트·프롬프트(링커리어 커뮤니티 글)](https://community.linkareer.com/employment_data/6002548) — 커뮤니티 — 라이선스: 명시 없음
  - 핵심 구조: 제출 전 셀프 체크(글자 수 80% 이상, STAR 구조, 추상어를 숫자·사례로, 직무 연관, 블라인드 항목 미기재, 존댓말 일관, 문장 40자 이내, AI 상투구, 맞춤법). 프롬프트 3단계: 1차 논리 점검(채용담당자 역할) → 2차 표현 개선(경험·수치는 바꾸지 않는 조건) → 3차 AI 티 점검. 첨삭과 대필을 구분하고 면접 설명 불가 경고.
  - 점수: 4 / 5 / 4 / 5 → 평균 4.5
- 후보 2(검색 요약으로만 확인, 본문 미열람이라 점수 안 매김): 지어내지 말고 정보 부족하면 질문하게 하는 지시문이 있다는 블로그 글. 자소설닷컴·잡플래닛 글은 접근 불가(403).
- 가져올 점: "첨삭이지 대필 아님" 원칙, 경험·수치 보존 조건, 블라인드 항목 점검, 3단계 분리.
- 버릴 점: 대기업 AI 평가가 STAR를 본다는 식의 근거 없는 주장, 강의·서비스 홍보 성격.
- 판정: 참고할 원본 있음. 한국 채용 관행(블라인드, 글자 수 제한)이 이미 반영됨. 라이선스 불명이라 문구는 재작성.

#### 6. 뉴스레터 초안
- 후보 1: aj-geddes/useful-ai-prompts content-creation/email-newsletter-strategist.md — 깃허브 — 라이선스: MIT. 머리 부분만 읽음: 역할·컨텍스트·입력 처리(브랜드, 독자, 목표 필수)로 구성된 XML 형식의 다회차 "뉴스레터 전략" 프롬프트. 초안 한 편 쓰기용이 아니라 프로그램 설계용.
  - 점수: 3 / 3 / 2 / 1 → 평균 2.3
- 후보 2: Google Workspace [프롬프트 예시(커뮤니케이션)](https://workspace.google.com/intl/en_in/resources/ai/prompts-for-communications) — 공식 — 라이선스: 명시 없음. 뉴스레터·교정 예시는 없음(프레스릴리스, 브리핑, 사내 메모뿐). 단, Persona/Task/Context/Format 4요소와 [대괄호] 자리표시 구조는 참고 가능.
- 참고 기준: [KISA 불법스팸 안내서 7차 개정 보도자료(2026-03-04)](https://www.kisa.or.kr/402/form?postSeq=2577) — 공공. 광고성 정보는 사전 동의 필요, "혜택 알림" 같은 모호한 표기 불가. 이 문서에는 (광고) 표기·야간 제한 내용이 없었고 이메일 뉴스레터 직접 언급도 없음. 정확한 요건은 안내서 원문 확인 필요.
- 가져올 점: 독자·목적·톤·주제 입력칸. 광고성 뉴스레터면 수신동의·수신거부 문구 점검 안내.
- 판정: 쓸 만한 원본 없음 — 직접 설계.

#### 7. 선물 고르기
- 열람 성공한 후보 없음. Tom's Guide 글은 본문(프롬프트)이 잘려 읽지 못했고 Microsoft 365 글은 연결 오류(ECONNRESET)로 접근 불가. 검색 결과 스니펫으로만 확인: 받는 사람·행사·나이·관심사·예산·피할 것 같은 필드가 흔한 공통 구조. 이는 직접 읽은 근거가 아니라 참고 메모.
- f/awesome-chatgpt-prompts(CC0)에서 제목 기준 선물 관련 항목 없음(3,259개 act 제목 확인).
- 판정: 쓸 만한 원본 없음 — 직접 설계. 필드 아이디어(예산 구간, 이미 가진 것, 피할 것, 관계, 한국 경조사 상한 개념 등)는 직접 구성.

#### 8. 이사·행사 체크리스트
- 후보 1: [토스피드 이사 후 체크리스트](https://toss.im/tossfeed/article/after-move-checklist) — 민간 콘텐츠 — 라이선스: 명시 없음 — 프롬프트 아님, 참고 기준.
  - 핵심 구조: 이사 전(인터넷 이전 신청) → 입주 직후(가스 계량기 기록·명의 변경) → 14일 이내 전입신고·확정일자 → 주소 변경(주거래 은행, 우편물 전송) → 연말정산 공제 확인(조건 포함).
  - 점수(체크 항목 기준): 4 / 4 / 5 / 5 → 평균 4.5, 다만 프롬프트로는 0이므로 4.0으로 반영.
- 검색 결과 스니펫(미열람): 전입신고 14일, 과태료, 정부24 우편물 전송 등. 기한·과태료는 정부24·주민센터 재확인 필요하다고 해당 요약도 경고함.
- 가져올 점: 시간순(이사 전/당일/14일 이내/그 후) 구성, 조건·기한 명시.
- 버릴 점: 세법 공제 상세는 개인 상황별이라 템플릿 안에서 단정 금지.
- 판정: 쓸 만한 원본 없음 — 직접 설계. 행사(돌잔치·집들이 등) 체크리스트는 후보 자체를 못 찾음.

#### 9. 가계부·절약
- 후보 1: aj-geddes/useful-ai-prompts financial-planning/personal-budget-optimizer.md — 깃허브 — 라이선스: MIT. 머리 부분만 읽음: 12년 경력 재무 코치 역할, 예산 설계·부채 상환·비상금, 쓰지 말아야 할 경우(세금 신고·투자 선정) 명시. 미국식 AFC 자격 설정.
  - 점수: 3 / 3 / 2 / 1(한국 소득·공제·계좌 관행 없음) → 평균 2.3
- 후보 2: [토스피드 가계부 작성의 모든 것](https://toss.im/tossfeed/article/household-ledger) — 민간 — 라이선스: 명시 없음. 프롬프트 아님. 대/소분류 분류 → 소비 평가 메모 → 지출 계획 → 재미 요소. 고정비/변동비 틀은 이 글에는 없었음.
  - 점수(기준 문서로서): 4 / 3 / 4 / 5 → 평균 4.0
- 후보 3: OpenAI Academy AI@Home(주제 11 참조)의 예산형 식단 — 가족 수·장보기 예산·식이 제한 입력 → 1주 메뉴+장보기 목록. 가계부와는 다름.
- 참고(미열람 검색 스니펫): "첫 달은 고정비 먼저 정리", "주 1회 점검", "선저축 후지출" 조언은 기사 요약으로만 확인, 원문은 열지 않았음.
- 가져올 점: 분류 입력 → 점검 → 다음 달 계획 순서, 한 번 과소비한 뒤 극단적으로 줄이지 않기(토스 글).
- 판정: 쓸 만한 원본 없음 — 직접 설계. 투자·세무 영역은 범위 밖으로 선 긋기(후보 1처럼 "쓰지 말아야 할 경우" 명시는 좋은 패턴).

#### 10. 운동 루틴
- 후보 1: [질병관리청 건강정보 — 성인 신체활동 기준](https://health.kdca.go.kr/healthinfo/biz/health/gnrlzHealthInfo/gnrlzHealthInfo/gnrlzHealthInfoView.do?cntnts_sn=6251) — 공공 — 라이선스: 명시 확인 못 함 — 프롬프트 아님, **참고 기준**: 중강도 유산소 주 150~300분 또는 고강도 75~150분(고강도 1분=중강도 2분), 근력 주 2일 이상(8~12회), PAR-Q 한 문항이라도 "예"면 고강도 전 의사 상담, 준비·정리운동.
- 후보 2: aj-geddes/useful-ai-prompts health-wellness/workout-routine-designer.md — MIT. 머리 부분만 읽음: 목표·수준·시간·장비 입력, 점진적 과부하, "재활·의료 처방은 쓰지 말 것" 명시.
  - 점수: 3.5 / 3.5 / 3 / 2 → 평균 3.0
- 후보 3: OpenAI Academy AI@Home Prompt 4 — 공간·시간·신체 제약 입력 → 30분 저충격 무기구 루틴. 라이선스 명시 없음. 점수: 4 / 3 / 5 / 3 → 3.8
- 후보 4: f/awesome-chatgpt-prompts "Personal Trainer", "Virtual Fitness Coach" (CC0) — 한 문단 수준. 점수 평균 약 2.0.
- 가져올 점: 입력칸(수준·시간·장비·통증/제약), 의사 상담 안내, 기준값은 KDCA 수치에 맞춤, 점진적 증가.
- 버릴 점: 영양·체중 감량 처방, 후보 4의 전문가 가장 롤.
- 판정: 참고할 원본 있음(기준 문서 + 구조). 건강 관련이라 수치는 KDCA 기준과 대조해 재작성.

#### 11. 공문·약관 쉽게 읽기
- 후보 1: OpenAI Academy [AI @ Home](https://academy.openai.com/public/resources/ai-at-home-2025-12-03) Prompt 6 "헷갈리는 서류/편지" — 공식 — 라이선스: 명시 없음(Academy 이용약관 링크만)
  - 핵심 구조: 서류 내용 붙여넣기 → 쉬운 말 설명 + 해야 할 일 + 보험사 등에 확인하라는 안내. 같은 페이지 다른 프롬프트는 학교 선생님께 쓰는 메일, 주간 일정 등.
  - 점수: 4 / 3 / 5 / 1 → 평균 3.3
- 참고 기준 A: [e-생활법령 약관 페이지(easylaw)](https://www.easylaw.go.kr/CSA/template/hwp/csm/2985/2-1-3-1/parsed/content.view.html) — 발행 기관 페이지에 명시 없음, 정부 소비자 안내로 보임 — 라이선스: 명시 없음. 내용: 약관 정의, 중요 내용은 굵게·색으로 표시해야 함, 사업자의 명시·설명·사본 교부 의무, 불공정 조항 무효 유형, 변경 시 7일(불리하면 30일) 사전 고지 및 신구 대비.
- 참고 기준 B: 문화체육관광부 쉬운 공공언어 사용 운동 기사(korea.kr, 2013) — 공공. 외래어·한자어·전문용어 남용 문제와 인증제를 설명하나 구체적 "쉬운 글 기준" 목록은 없음. 국립국어원 「한눈에 알아보는 공공언어 바로 쓰기」·「쉬운 공문서 쓰기 길잡이」는 검색에서 존재만 확인했고 본문은 열지 못함(국립국어원 PDF는 용량 초과 오류).
- 가져올 점: "붙여넣기 → 쉬운 말 → 내가 할 일/기한 → 확인할 곳" 출력 구조, 중요 조항(해지·위약금·자동갱신·개인정보) 찾기 목록(참고 기준 A 활용).
- 버릴 점: 법률 판단 단정. 불공정 여부는 "의심 지점 표시"까지만 해야 함.
- 판정: 참고할 원본 있음(약함). 한국 공문·약관 특화 프롬프트는 못 찾음 → 직접 설계.

#### 12. 아이 숙제 설명
- 후보 1: [숙제와 수행평가에서 지켜야 할 선(틸노트)](https://tilnote.io/pages/6a5c3a66aa6a6e4fdd71d0d9.md) — 블로그/전자책 — 라이선스: 명시 없음 — 프롬프트 아님, **사용 원칙**: 아이디어 얻기·다듬기(본인 초안 후)는 허용, 답안 작성은 불가. 힌트·유사 예시는 가능, 복사 답안은 불가. AI 정보는 검증, 학교 규칙 우선, 시험엔 사용 금지. 학년별 질문(저학년 "누가 썼지", 고학년 "AI가 어느 단계를 도왔나"). 힌트 프롬프트 순서는 이 글에 없음.
  - 점수(원칙 문서로서): 4 / 3 / 4 / 4 → 평균 3.8, 프롬프트 부재로 3.0 반영.
- 위키독스 "답 말고 힌트 줘"(wikidocs.net/443871)는 접근 불가(403).
- 검색 스니펫으로만 본 공통 방향: 정답 대신 힌트 1개씩, 아이가 자기 말로 다시 설명.
- 가져올 점: 학년 수준 입력, "정답 대신 단계별 힌트", 학교·교사 규칙 우선, 마지막에 아이가 다시 설명.
- 판정: 쓸 만한 원본 없음 — 직접 설계. 한국 교과·학년 맥락과 힌트 방식을 새로 짜야 함.

#### 13. 경조사 문자(축하·조의)
- 후보 1: [부고 문자 작성법과 상황별 위로 답장 문구](https://www.ajd.co.kr/contents/basic-tip/detail/부고_문자_작성법과_상황별_위로_답장_문구_예시_모음-92094) — 민간 정보글 — 라이선스: 명시 없음 — 프롬프트 아님, 예절 기준.
  - 구조: 부고 문자 필수 항목(고인 성함과 관계, 별세 일시, 빈소·호실, 발인, 장지는 확정 시, 상주 연락처, 위치) 및 사전 확인. 위로 답장은 짧고 진심으로, 참석 여부 상황별(참석/불참/늦게 앎), 사인 묻지 않기, 답장 부담 덜어 주기.
  - 점수: 4 / 4 / 4 / 5 → 평균 4.3(기준 문서로서, 프롬프트 아님)
- 후보 2: [경조사에 어울리는 인사말(GQ Korea)](https://www.gqkorea.co.kr/?p=234024) — 매체 — 라이선스: 명시 없음 — 결혼·개업·합격·병문안·조문·출산·이사·생일별 기본 구조와 주의점(조문엔 이모티콘·줄임말 금지, 조언은 길면 잔소리, 병문안은 상태를 캐묻지 않기).
  - 점수: 3.5 / 4 / 4 / 5 → 평균 4.1
- 가져올 점: 행사 유형 × 관계(친구·직장 상사·거래처) × 참석 여부 입력칸, 짧고 담백, 조문 문자엔 이모티콘 금지, 사인·상세 사정 묻지 않기, 부고는 확정된 정보만.
- 버릴 점: 블로그마다 표현이 다르므로 정형 문구 암기식 예시는 지양.
- 판정: 쓸 만한 원본 없음 — 직접 설계. 위 두 글을 한국 예절 기준(참고)으로 삼음.

---

### 이 묶음에서 공통으로 보인 좋은 패턴
- 입력칸 먼저: 독자 한 명·목적·톤·반드시 들어갈 사실(숫자, 이름, 일시) 같은 구체 필드를 채우게 함(인스타, 유튜브, 자소서, OpenAI 이메일 예시).
- "바꾸지 말 것" 선언: 의미·숫자·고유명사·경험을 보존하고 없던 내용을 추가하지 말라는 조건(korean-humanizer, 자소서 2차 프롬프트).
- 출력 형식 지정과 사후 점검: 구조(후킹/본문/행동)와 숫자 일치, 확인 안 된 단정(최고·효능) 점검 체크리스트(promptcorelab, 링커리어).
- 쓰지 말아야 할 경우를 명시: 의료 처방, 세금 신고, 투자, 법률 판단은 범위 밖으로 선 긋기(aj-geddes 프롬프트들, 의사 상담 PAR-Q).
- 한국 상황은 프롬프트가 아니라 공공·민간 안내문에 있음: 부고 필수 항목, 전입신고 14일, KDCA 운동 기준, 표시광고 4유형, 블라인드 항목. 템플릿에 이 기준을 변수·점검 항목으로 직접 넣어야 함.
- 사람이 최종 확인하라는 안내(DEV 대본, 토스 가계부, 이사 기한 재확인)를 템플릿 끝에 넣는 습관.

### 접근 불가 / 확인 못 한 출처
- 접근 불가(HTTP 403): 자소설닷컴 블로그 글(jasoseol.com), 위키독스 340828 및 443871, 잡플래닛 자소서 글.
- 연결 오류(ECONNRESET): Microsoft Copilot 일상 활용 글(microsoft.com/…/10-fun-ways-to-use-copilot), Microsoft 365 life hacks 선물 글.
- 용량 초과 오류: 국립국어원 뉴스 PDF(korean.go.kr/nkview/news_pdf/2022_8.pdf), f/awesome-chatgpt-prompts 원본 prompts.csv는 WebFetch 한도 초과로 `gh api`로 파일 1개만 받아 act 제목 확인.
- 본문이 비어 읽지 못함: Tom's Guide 선물 프롬프트 글.
- 리다이렉트로 사라짐: Anthropic 프롬프트 라이브러리 개별 페이지(prose-polisher, second-grade-simplifier, hashtag-hero 등) 전부 모범사례 문서로 이동.
- 저장소 없음(404): cookies5555/Legit_Engineers(GPTers 한국어 번역본 설치 프로젝트로 소개됨, 라이선스 불명).
- 열람 못 함: Google Gemini 프롬프트 가이드 101/프롬프트 갤러리(검색 결과에서 존재만 확인), OpenAI "Writing" 페이지, Microsoft Copilot 프롬프트 갤러리는 비즈니스 중심(함수 필터 기준 129개)이고 앞 100,000자만 읽었으며 개인 생활 항목은 보이지 않음.
- 라이선스 메모: f/awesome-chatgpt-prompts는 GitHub API상 NOASSERTION이나 README가 프롬프트·데이터 CC0, 코드·사이트 MIT라고 밝힘. 다만 이 묶음 주제에서는 한 문단짜리가 대부분이라 품질이 낮음(Proofreader, Personal Trainer, Cover Letter 등).
