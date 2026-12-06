# 프롬프트 리서치 보고서: 좋은 프롬프트의 공통점과 프롬핏 개선안

- 조사일: 2026-12-06
- 대상: 영상 20편, 저장소 30곳, 사이트 20곳 (총 70곳)
- 비교 대상: `content/prompts/*.mdx`(템플릿 12개), `content/courses/courses.json`, `content/courses/beginner/*.mdx`, `content/guides/basics/*.mdx`, `content/catalog/skills.json`
- 출처별 원본 노트: `C:/Users/User/AppData/Local/Temp/claude/s/740838925697/scratchpad/prompt-research/` (video-01~20, repo-01~30, site-01~20)

> 이 보고서에 나오는 프롬프트 문구는 모두 요약하거나 새로 쓴 것입니다. 다른 사람의 프롬프트를 그대로 옮기지 않았습니다.

---

## 1. 한눈에 보기

### 1-1. 무엇을 모았나

| 구분 | 전체 | 끝까지 읽음 | 일부만 읽음 | 못 읽음 |
|---|---|---|---|---|
| 영상 | 20 | 15 | 5 (09, 13, 14, 19, 20) | 0 |
| 영상에서 나온 GitHub 저장소 | 1 | 1 (저장소 18번과 같음) | - | - |
| 저장소 | 30 | 15 | 13 | 2 (28, 29) |
| 사이트 | 20 | 7 | 8 | 5 (07, 11, 14, 15, 16) |
| **합계** | **70** | **37** | **26** | **7** |

- **영상에서 나온 GitHub 저장소는 1곳입니다.** 20편 모두 설명란과 고정 댓글을 확인했는데, GitHub 링크는 영상 07의 `addyosmani/agent-skills` 하나뿐이었습니다(설명란과 고정 댓글). 이 저장소는 저장소 30곳 목록에도 들어 있어(18번) 그쪽에서 한 번만 분석했습니다. 나머지 영상은 bit.ly 홍보 링크나 자체 사이트 링크만 있었습니다. 영상 20이 말로 소개한 promptfoo도 저장소 목록에서 따로 분석했습니다.
- 화면에 프롬프트가 나오는 영상은 해당 장면을 초 단위로 직접 확인했습니다(예: 영상 01의 5:07·7:23·8:51·9:49·11:21, 영상 04의 12:38·14:07, 영상 20의 25:27 등). 말로만 진행하는 영상은 자막 전체를 읽었습니다. 영상 09와 13은 화면 캡처가 회색이나 검은색으로만 나와 화면 확인을 하지 못했습니다.

### 1-2. 프롬핏이 할 일 10가지 (효과 대비 노력 순)

| 순위 | 할 일 | 효과 | 노력 | 근거 |
|---|---|---|---|---|
| 1 | **초급 3강에 "왜(목적)"를 넣고, 4강을 "목적과 상황" 중심으로 바꾸기.** 역할은 "말투와 관점을 바꾸는 선택 사항"으로 낮춥니다. | 높음 | 작음 | [V06](https://www.youtube.com/watch?v=KCc5xTbLBKY), [V07](https://www.youtube.com/watch?v=NDVAXNHUlio), [V19](https://www.youtube.com/watch?v=T9aRN5JkmL8), [S03](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/overview), [S10](https://learnprompting.org) |
| 2 | **"AI가 먼저 묻게 하기"를 초급으로 올리기.** 새 템플릿 1개와 초급 레슨 1개를 만듭니다. | 높음 | 작음 | [V06](https://www.youtube.com/watch?v=KCc5xTbLBKY), [V07](https://www.youtube.com/watch?v=NDVAXNHUlio), [R18](https://github.com/addyosmani/agent-skills) |
| 3 | **기존 템플릿 12개 공통 손질.** 긴 자료 뒤에 지시를 한 번 더 적고, "모르면 먼저 3개까지 물어봐"와 "보내기 전에 스스로 점검" 선택지를 넣습니다. | 높음 | 작음 | [S03](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/overview), [S08](https://cloud.google.com/discover/what-is-prompt-engineering), [R03](https://github.com/microsoft/generative-ai-for-beginners), [R05](https://github.com/nidhinjs/prompt-master) |
| 4 | **"예전 팁 vs 지금" 카드 만들기.** "단계별로 생각해", 칭찬과 압박, 대문자 강조, 역할 부여의 효과를 바로잡습니다. | 높음 | 작음 | [V06](https://www.youtube.com/watch?v=KCc5xTbLBKY), [S04](https://developers.openai.com/api/docs/guides/prompt-engineering), [S03](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/overview) |
| 5 | **"내 프롬프트 점검기" 템플릿.** 붙여 넣은 프롬프트를 실행하지 않고 점수와 고친 버전을 줍니다. | 높음 | 중간 | [R17](https://github.com/github/awesome-copilot), [R05](https://github.com/nidhinjs/prompt-master), [R11](https://github.com/langgptai/LangGPT) |
| 6 | **아첨 막기와 검증 질문 습관을 9강에 보강.** 중립 질문, 루브릭 평가, 답 뒤에 확인 질문 3개 붙이기를 다룹니다. | 높음 | 작음 | [V14](https://www.youtube.com/watch?v=8ib4Qnh2HFE), [V02](https://www.youtube.com/watch?v=sZOtktEt63c), [R12](https://github.com/anthropics/skills) |
| 7 | **긴 대화 관리.** 7강에 "새 창으로 넘어갈 때" 체크리스트를 넣고, 인계 요약 템플릿을 만듭니다. | 중간 | 작음 | [V16](https://www.youtube.com/watch?v=BwXremQ-i6I), [V10](https://www.youtube.com/watch?v=BBPQYtR7oUk), [R05](https://github.com/nidhinjs/prompt-master) |
| 8 | **스킬 카탈로그 정리.** 4개를 추가하고, Composio 항목 2개를 교체하거나 경고를 달고, 별 수와 라이선스 맵을 갱신합니다. | 중간 | 작음 | [R12](https://github.com/anthropics/skills), [R18](https://github.com/addyosmani/agent-skills), [R14](https://github.com/coreyhaines31/marketingskills), [R07](https://github.com/ComposioHQ/awesome-claude-skills) |
| 9 | **"개발" 카테고리 신설.** 에러 메시지 해석, 재현 먼저 버그 고치기 템플릿부터 시작합니다. | 중간 | 작음 | [S12](https://manus.im/blog/Context-Engineering-for-AI-Agents-Lessons-from-Building-Manus), [R18](https://github.com/addyosmani/agent-skills) |
| 10 | **중급 트랙 뼈대를 "기법" 중심으로 다시 짜기.** 구분자, 체이닝, 자기 검토, 루브릭, 맥락 관리를 넣고 기존 업무 주제는 실습 소재로 씁니다. | 높음 | 큼 | [R09](https://github.com/dair-ai/Prompt-Engineering-Guide), [R10](https://github.com/NirDiamant/Prompt_Engineering), [V20](https://www.youtube.com/watch?v=k1njvbBmfsw), [S02](https://www.promptingguide.ai) |

---

## 2. 좋은 프롬프트의 공통점

### 2-1. 거의 모든 출처가 동의하는 한 가지

**"내 상황을 모르는 유능한 동료에게 일을 맡기듯 쓰라"**는 것입니다. 표현만 다를 뿐 같은 말이 계속 나옵니다.

- Anthropic: 맥락 없는 동료에게 보여 줘도 이해되는지 보는 "동료 테스트" ([S03](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/overview), [S05](https://github.com/anthropics/prompt-eng-interactive-tutorial))
- Anthropic 라운드테이블: 임시직 직원에게 설명하듯 ([V19](https://www.youtube.com/watch?v=T9aRN5JkmL8))
- prompts.chat: 똑똑하지만 처음 보는 사람 ([R01](https://github.com/f/prompts.chat))
- OpenAI: 추론 모델은 시니어 동료, 일반 모델은 주니어 동료처럼 대하기 ([S04](https://developers.openai.com/api/docs/guides/prompt-engineering))

2026년 출처들은 여기에 세 가지를 더 강조합니다. **왜 하는지 말하기, 성공 기준 주기, 결과 검증하기**입니다 ([V02](https://www.youtube.com/watch?v=sZOtktEt63c), [V07](https://www.youtube.com/watch?v=NDVAXNHUlio), [V14](https://www.youtube.com/watch?v=8ib4Qnh2HFE), [R13](https://github.com/alirezarezvani/claude-skills), [R18](https://github.com/addyosmani/agent-skills)).

### 2-2. 단계별 기법 지도

출처 수는 노트에서 그 기법을 다룬 곳을 센 대략의 값입니다. 못 읽은 7곳은 세지 않았습니다.

#### 초급: 질문 하나를 잘 쓰기

| 기법 | 쉬운 설명 | 지지 출처 | 비고 |
|---|---|---|---|
| 구체적으로 쓰기 | 할 일, 대상, 길이를 적는다 | 30곳 이상 | 이견 없음 |
| 출력 형식 정하기 | 표, 목록, 분량을 정한다 | 약 25곳 | 이견 없음 |
| **목적(왜) 말하기** | 이 결과로 무엇을 하려는지 적는다 | 약 20곳 | 2025~26년 출처에서 비중이 가장 커짐 |
| 예시 주기 | 원하는 모양을 1~3개 보여 준다 | 약 25곳 | 프롬핏은 1~2개로 시작, 3~5개까지 |
| 역할 주기 | "너는 ~야" | 약 22곳 | **의견이 갈림** (2-4 참고) |
| 막연한 말을 숫자로 | "간략히" 대신 "3문장" | [R05](https://github.com/nidhinjs/prompt-master), [S08](https://cloud.google.com/discover/what-is-prompt-engineering), [S20](https://winspec.co.kr/community/lecture/137145333) | |
| 대화로 다듬기 | 한 번에 끝내려 하지 않는다 | 약 16곳 | |
| 모르면 모른다고 하게 하기 | 지어내지 않을 출구를 준다 | 약 16곳 | [R02](https://github.com/rockbenben/ChatGPT-Shortcut): 출처를 요구하면 가짜 인용이 생길 수 있음 |
| **AI가 먼저 묻게 하기** | 일을 시작하기 전에 AI가 질문한다 | 약 10곳 | 2026년 출처들은 **입문 기법**으로 다룸 |

#### 중급: 들쭉날쭉한 결과 다잡기

| 기법 | 쉬운 설명 | 지지 출처 | 비고 |
|---|---|---|---|
| 지시와 자료 나누기 | 자료를 `<자료>` 같은 표시로 감싼다 | 약 17곳 | 표시 형식(XML, Markdown 등)은 크게 중요하지 않음 |
| 긴 자료는 위, 질문은 아래 | 핵심 지시는 끝에서 한 번 더 | [S03](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/overview), [S08](https://cloud.google.com/discover/what-is-prompt-engineering), [V13](https://www.youtube.com/watch?v=ysPbXH0LpIE), [R03](https://github.com/microsoft/generative-ai-for-beginners) | |
| "하지 마" 대신 "이렇게 해" | 금지만 하지 말고 대신 할 일을 준다 | [S01](https://www.promptingguide.ai/kr), [S03](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/overview), [V06](https://www.youtube.com/watch?v=KCc5xTbLBKY) | 의견이 갈림 |
| 단계로 나누기(체이닝) | 추출 → 개요 → 작성 | 약 15곳 | [S17](https://www.promptquorum.com/ko/prompt-engineering): 단계마다 오류가 쌓이니 중간에 확인 |
| 스스로 검토하게 하기 | 초안 → 기준으로 검토 → 수정 | 약 12곳 | 사실 확인이 아니라 분류일 뿐이라는 비판도 있음 ([V08](https://www.youtube.com/watch?v=GlvOHXJT_gI) 댓글) |
| **아첨 막기** | "좋지?" 대신 "장단점과 실패 조건" | [V02](https://www.youtube.com/watch?v=sZOtktEt63c), [V14](https://www.youtube.com/watch?v=8ib4Qnh2HFE), [R19](https://github.com/garrytan/gstack) | 2026년 출처일수록 강조 |
| 긴 대화 관리 | 요약해서 새 채팅으로 넘긴다 | [V10](https://www.youtube.com/watch?v=BBPQYtR7oUk), [V16](https://www.youtube.com/watch?v=BwXremQ-i6I), [R05](https://github.com/nidhinjs/prompt-master), [S12](https://manus.im/blog/Context-Engineering-for-AI-Agents-Lessons-from-Building-Manus) | 일반 사용자에게도 해당 |
| 재사용 맥락 파일 | 나와 내 일을 정리한 문서를 매번 붙인다 | [V05](https://www.youtube.com/watch?v=hLFnGFYJ3vs), [R14](https://github.com/coreyhaines31/marketingskills), [R15](https://github.com/pbakaus/impeccable) | |
| 빈칸 템플릿 | `{{변수}}`로 재사용 | [R01](https://github.com/f/prompts.chat), [R23](https://github.com/promptfoo/promptfoo), [V15](https://www.youtube.com/watch?v=vD0E3EUb8-8) | |

#### 고급: 시스템과 에이전트

- **성공 기준, 완료 조건, 하지 않을 것**: [V07](https://www.youtube.com/watch?v=NDVAXNHUlio), [R04](https://github.com/linshenkx/prompt-optimizer), [R11](https://github.com/langgptai/LangGPT), [R18](https://github.com/addyosmani/agent-skills)
- **붙여 넣은 자료는 지시가 아니라 데이터로 다루기(프롬프트 인젝션 방어)**: [R05](https://github.com/nidhinjs/prompt-master), [R06](https://github.com/blader/humanizer), [R09](https://github.com/dair-ai/Prompt-Engineering-Guide), [S02](https://www.promptingguide.ai)
- **에이전트에게 일 맡기기**: 시작 상태와 목표 상태, 허용·금지 행동, 멈출 조건, 되돌릴 수 없는 행동 전 확인. [V17](https://www.youtube.com/watch?v=XSZP9GhhuAc), [R05](https://github.com/nidhinjs/prompt-master), [S03](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/overview)
- **컨텍스트 엔지니어링**: 무엇을 넣고, 고르고, 줄이고, 분리할지 설계. [V10](https://www.youtube.com/watch?v=BBPQYtR7oUk), [V16](https://www.youtube.com/watch?v=BwXremQ-i6I), [S12](https://manus.im/blog/Context-Engineering-for-AI-Agents-Lessons-from-Building-Manus)

#### 전문가: 프롬프트를 제품처럼 관리하기

- **평가와 A/B 비교, AI 채점관(루브릭)**: [V17](https://www.youtube.com/watch?v=XSZP9GhhuAc), [V20](https://www.youtube.com/watch?v=k1njvbBmfsw), [R23](https://github.com/promptfoo/promptfoo). [R19](https://github.com/garrytan/gstack)는 평가해 보니 그냥 요청한 것보다 못한 스킬을 삭제했다고 밝힙니다.
- **스킬과 단계적 공개**: [V18](https://www.youtube.com/watch?v=CEvIs9y1uog), [R12](https://github.com/anthropics/skills), [R18](https://github.com/addyosmani/agent-skills)
- **자동 최적화와 버전 관리**: [R26](https://github.com/gepa-ai/gepa), [R13](https://github.com/alirezarezvani/claude-skills), [S04](https://developers.openai.com/api/docs/guides/prompt-engineering)

### 2-3. 2026년 모델 기준으로 낡은 팁

| 낡은 팁 | 근거 | 이렇게 바꾸기 |
|---|---|---|
| "단계별로 생각해 보자" | [V06](https://www.youtube.com/watch?v=KCc5xTbLBKY), [V17](https://www.youtube.com/watch?v=XSZP9GhhuAc), [R05](https://github.com/nidhinjs/prompt-master), [S04](https://developers.openai.com/api/docs/guides/prompt-engineering)가 추론 모델에는 쓰지 말라고 함 | 추론(사고) 설정을 쓰고, 지시는 목표와 제약 위주로 |
| 칭찬, 압박, "깊게 숨 쉬고" | [V01](https://www.youtube.com/watch?v=pGByFXOtAh8)은 권장, [V02](https://www.youtube.com/watch?v=sZOtktEt63c)·[V06](https://www.youtube.com/watch?v=KCc5xTbLBKY)·[R04](https://github.com/linshenkx/prompt-optimizer)는 빼야 할 것으로 봄 | 쓰지 않기 |
| 대문자 CRITICAL, MUST 강조 | [S03](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/overview): 최신 모델은 과하게 반응 | 평범한 말로 쓰고 이유를 붙이기 |
| 답의 첫머리를 미리 채워 두기(prefill) | [V13](https://www.youtube.com/watch?v=ysPbXH0LpIE), [S05](https://github.com/anthropics/prompt-eng-interactive-tutorial), [S06](https://github.com/anthropics/courses) | 최신 Claude 모델은 지원하지 않음. 형식 지시로 대신 |
| 역할을 주면 정답률이 오른다 | [S10](https://learnprompting.org) 스스로 효과가 약하다고 함 | 역할은 말투와 관점을 정할 때만 |
| "영어로 쓰면 더 낫다" | [V03](https://www.youtube.com/watch?v=SEAEybUwFGo)(2025-06 방송) | 다시 확인이 필요. 한국어로 충분하다는 쪽이 일반적 |
| temperature, top-p 조절 | [V09](https://www.youtube.com/watch?v=EZqY_mnHfTI), [S18](https://sundryy.tistory.com) | 채팅 앱 사용자에게는 해당 없음 |
| 예시를 많이, 비슷하게 | [V17](https://www.youtube.com/watch?v=XSZP9GhhuAc), [S12](https://manus.im/blog/Context-Engineering-for-AI-Agents-Lessons-from-Building-Manus): 예시를 그대로 베끼는 문제 | 1~3개를 서로 다르게. 형식을 맞출 때만 |

text-davinci-003 시절 예시([S01](https://www.promptingguide.ai/kr), [S18](https://sundryy.tistory.com), [R09](https://github.com/dair-ai/Prompt-Engineering-Guide))와 "딸기에 r이 몇 개" 같은 예시([V12](https://www.youtube.com/watch?v=p09yRj47kNM))도 낡았습니다.

### 2-4. 출처끼리 의견이 갈리는 점

1. **역할 부여.** 입문 자료 대부분은 "너는 ~야"를 기본으로 가르칩니다. Anthropic([V19](https://www.youtube.com/watch?v=T9aRN5JkmL8), [S03](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/overview))과 [V06](https://www.youtube.com/watch?v=KCc5xTbLBKY), [R05](https://github.com/nidhinjs/prompt-master)는 실제 상황을 솔직하게 설명하는 편이 낫다고 합니다. **결론: 역할은 말투를 정하는 도구일 뿐 필수가 아닙니다.**
2. **금지문.** 긍정형으로 쓰라는 쪽([S01](https://www.promptingguide.ai/kr), [S03](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/overview))과 금지 목록이 효과적이라는 쪽([R15](https://github.com/pbakaus/impeccable), [R08](https://github.com/YouMind-OpenLab/awesome-nano-banana-pro-prompts))이 있습니다. **결론: "하지 마"만 쓰지 말고 대신 할 일을 함께 주고, 피할 것은 구체적으로 이유와 함께 적습니다.**
3. **구조화(JSON, XML, 섹션 템플릿).** 정밀하게 통제할 일에는 효과가 있지만, 창의적인 일이나 최신 모델에서는 차이가 작습니다([V08](https://www.youtube.com/watch?v=GlvOHXJT_gI) 댓글, [R11](https://github.com/langgptai/LangGPT) 스스로 인정).
4. **"프롬프트 엔지니어링은 끝났다."** [V04](https://www.youtube.com/watch?v=3EchTw4UVs8)와 [V05](https://www.youtube.com/watch?v=hLFnGFYJ3vs)는 말로 맥락을 길게 쏟으라고 하고, [V02](https://www.youtube.com/watch?v=sZOtktEt63c)와 [V14](https://www.youtube.com/watch?v=8ib4Qnh2HFE)는 문제 정의와 검증이 더 중요해졌다고 반박합니다. 공통점은 **문구 요령보다 맥락과 의도가 중요하다**는 것입니다. V04는 광고 영상이라 근거가 약합니다.
5. **체이닝이 위험한가.** [R05](https://github.com/nidhinjs/prompt-master)는 위험하다고 하지만 과장으로 봅니다. 다른 출처들은 체이닝을 중급의 핵심 기법으로 다룹니다.

---

## 3. 프롬핏에 적용할 것

표의 "라이선스" 열은 어떻게 써도 되는지를 뜻합니다.

- **재작성 가능**: MIT·Apache·CC0입니다. 구조를 빌려 우리 말로 다시 쓰고 출처를 적습니다.
- **아이디어만**: 영상, 회사 문서, 라이선스 없음, AGPL·비상업 라이선스입니다. 문장을 가져오지 않습니다.

### 3-1. 이미 잘하고 있는 점

- **템플릿 12개가 대부분의 출처보다 앞서 있습니다.** `<자료>` 태그로 자료와 지시를 나누고, 자료 안의 문장을 지시로 받지 않게 하고, 모르는 것은 "확인 필요"로 표시하게 합니다. 빈칸이 남았을 때 쓸 기본값도 정해 두었습니다. 역할 문구가 없는 것도 최신 권장과 맞습니다.
- **낡은 팁이 어디에도 없습니다.** "단계별로 생각해", 칭찬, 대문자 강조가 없습니다.
- 6강의 예시 개수 안내와 9강의 "링크를 직접 열어 보기"는 정확합니다.
- 레슨 구성(개념, 전후 비교 대화, 따라 하기, 퀴즈)은 [R01](https://github.com/f/prompts.chat)과 [S05](https://github.com/anthropics/prompt-eng-interactive-tutorial)가 쓰는 방식과 같습니다.

### 3-2. 새 템플릿 후보

현재 템플릿은 모두 초급이고, 개발 카테고리는 0개, 이미지 생성용도 0개입니다.

| 템플릿 | 대상·레벨 | 하는 일 | 출처 | 라이선스 | 우선순위 | 노력 |
|---|---|---|---|---|---|---|
| AI가 먼저 묻게 하기 | 입문·초급 | 시작 전에 질문을 하나씩 하고, 질문마다 AI의 추측을 붙입니다. 목표·대상·성공 기준·하지 않을 것을 요약해 확인받기 전에는 결과물을 만들지 않습니다. | [R18](https://github.com/addyosmani/agent-skills), [V06](https://www.youtube.com/watch?v=KCc5xTbLBKY), [V07](https://www.youtube.com/watch?v=NDVAXNHUlio) | R18 MIT(재작성), 영상은 아이디어만 | 높음 | 작음 |
| 내 프롬프트 점검기 | 입문·초급~중급 | 붙여 넣은 프롬프트를 실행하지 않고 명확성·맥락·형식·제약을 1~5점으로 매긴 뒤 고친 버전 하나를 줍니다. | [R17](https://github.com/github/awesome-copilot), [R05](https://github.com/nidhinjs/prompt-master), [R11](https://github.com/langgptai/LangGPT) | MIT·Apache(재작성) | 높음 | 중간 |
| 내 말투로 다듬기 | 크리에이터·초급 | 내 글 2~3문단의 말투와 길이에 맞춰 초안을 고칩니다. 사실은 바꾸지 않습니다. | [R06](https://github.com/blader/humanizer), [R11](https://github.com/langgptai/LangGPT) | MIT·Apache(재작성) | 높음 | 작음 |
| 소크라테스식 튜터 | 학생·초급 | 정답을 바로 주지 않고 질문을 하나씩 던진 뒤 내 답을 평가합니다. | [R16](https://github.com/hesreallyhim/awesome-claude-code)에서 링크된 Bloom 튜터, [S19](https://fishpoint.tistory.com) | Bloom MIT, R16·S19는 아이디어만 | 높음 | 작음 |
| 자료에만 근거해 답하기 | 직장인·초급 | 자료에서 관련 문장을 먼저 짧게 뽑고 답합니다. 자료에 없으면 "자료에 없음"이라고 합니다. | [S05](https://github.com/anthropics/prompt-eng-interactive-tutorial), [R09](https://github.com/dair-ai/Prompt-Engineering-Guide) | S05 아이디어만, R09 MIT | 높음 | 작음 |
| 면접 연습 | 직장인·학생, 초급~중급 | AI가 면접관이 되어 질문을 하나씩 하고, 종료 단어를 말하면 총평을 줍니다. | [R01](https://github.com/f/prompts.chat), [V12](https://www.youtube.com/watch?v=p09yRj47kNM) | R01 CC0(자유), V12 아이디어만 | 높음 | 작음 |
| 에러 메시지 해석 | 개발자·초급 | 에러 전문을 줄이지 않고 받아 원인 후보, 확인 순서, 고칠 곳을 알려 줍니다. | [S12](https://manus.im/blog/Context-Engineering-for-AI-Agents-Lessons-from-Building-Manus) | 아이디어만 | 높음 | 작음 |
| 새 채팅 인계 요약 | 직장인·중급 | 확정된 것, 버린 안, 남은 할 일, 다음 대화 첫 문장을 정리합니다. 폐기된 정보는 뺍니다. | [V16](https://www.youtube.com/watch?v=BwXremQ-i6I), [R05](https://github.com/nidhinjs/prompt-master) | V16 아이디어만, R05 MIT | 높음 | 작음 |
| 아첨 없는 아이디어 평가 | 직장인·중급 | 평가 기준 5개를 먼저 제안하고 기준별 점수, 가장 약한 전제, 반대 의견을 줍니다. | [V14](https://www.youtube.com/watch?v=8ib4Qnh2HFE), [R19](https://github.com/garrytan/gstack) | V14 아이디어만, R19 MIT | 중간 | 작음 |
| 사실과 추측을 나눠 답하기 | 입문·초급 | 사실·의견·추측·불확실한 점으로 나눠 답합니다. "나눈다고 검증되는 것은 아님" 안내를 붙입니다. | [V08](https://www.youtube.com/watch?v=GlvOHXJT_gI) | 아이디어만 | 중간 | 작음 |
| 답 뒤에 확인 질문 3개 | 입문·초급 | 앞의 답에 대해 사실, 추론, 빠진 맥락을 묻는 후속 질문을 만듭니다. | [R12](https://github.com/anthropics/skills) | Apache(재작성) | 중간 | 작음 |
| 문서 함께 쓰기 3단계 | 직장인·중급(여러 번 대화) | 맥락 쏟기 → AI의 번호 질문에 답하기 → 섹션마다 후보를 골라 고치기 → 새 대화에서 독자 입장으로 읽기. | [R12](https://github.com/anthropics/skills) | Apache(재작성) | 중간 | 중간 |
| 외국어 회화 파트너 | 학생·초급 | 상황극을 하며 답을 짧게 하고, 틀린 표현을 교정합니다. | [V11](https://www.youtube.com/watch?v=_ZvnD73m40o), [R01](https://github.com/f/prompts.chat) | V11 구조만, R01 CC0 | 중간 | 작음 |
| 과제 피드백 | 학생·초급 | 강점, 개선점, 고칠 문장과 이유를 표로 줍니다. 대신 써 주지 않습니다. | [R17](https://github.com/github/awesome-copilot), [R07](https://github.com/ComposioHQ/awesome-claude-skills) | R17 MIT, R07 구조만 | 중간 | 작음 |
| 개요 → 비평 → 초안 | 학생·크리에이터, 중급 | 메모로 개요를 만들고, 약점을 비평받은 뒤 초안을 씁니다. | [V14](https://www.youtube.com/watch?v=8ib4Qnh2HFE) | 아이디어만 | 중간 | 중간 |
| 카피 3문항 자기 점검 | 크리에이터·중급 | 문구마다 그림이 그려지는지, 참·거짓을 가릴 수 있는지, 경쟁사도 쓸 수 있는 말인지 점검하고 다시 씁니다. | [R14](https://github.com/coreyhaines31/marketingskills) | MIT(재작성) | 중간 | 작음 |
| 콜드메일·제안 메일 | 직장인·초급 | 맥락·목적·말투·대상·형식을 채웁니다. 근거 없는 주장은 표시만 하고 쓰지 않습니다. | [R05](https://github.com/nidhinjs/prompt-master), [R14](https://github.com/coreyhaines31/marketingskills) | MIT(재작성) | 중간 | 작음 |
| 버그 고치기: 재현 먼저 | 개발자·중급 | 가정을 나열하고, 실패를 재현하는 테스트를 쓴 뒤 최소한만 고칩니다. | [R18](https://github.com/addyosmani/agent-skills) | MIT(재작성) | 중간 | 작음 |
| 근거를 대는 코드 리뷰 | 개발자·중급 | 지적마다 파일과 줄 위치, 코드 인용, 심각도를 붙입니다. | [R19](https://github.com/garrytan/gstack), [R24](https://github.com/Piebald-AI/claude-code-system-prompts) | R19 MIT, R24는 구조만(본문은 Anthropic 텍스트) | 중간 | 작음 |
| 스펙 먼저 쓰기 | 개발자·중급 | 목표, 테스트, 경계(항상 할 일, 먼저 물어볼 일, 절대 금지)를 나눈 스펙을 씁니다. | [R18](https://github.com/addyosmani/agent-skills) | MIT(재작성) | 중간 | 작음 |
| 하나의 원본을 여러 채널로 | 크리에이터·초급 | 한 글을 인스타·블로그·쇼츠 대본·뉴스레터로 바꿉니다. | [S19](https://fishpoint.tistory.com) | 아이디어만 | 낮음 | 작음 |
| 이미지 프롬프트 빌더 | 크리에이터·초급 | 피사체·스타일·조명·카메라·화면비·제외할 것을 채워 조립합니다. 실존 인물과 초상권 주의를 넣습니다. | [R05](https://github.com/nidhinjs/prompt-master), [R08](https://github.com/YouMind-OpenLab/awesome-nano-banana-pro-prompts) | R05 MIT, R08은 개별 권리 불명이라 문구 자체 작성 | 낮음 | 작음 |
| 코딩 에이전트 작업 지시서 | 개발자·고급 | 시작 상태, 목표 상태, 손대도 되는 파일, 금지 행동, 멈출 조건, 완료 기준을 적습니다. | [R05](https://github.com/nidhinjs/prompt-master), [V17](https://www.youtube.com/watch?v=XSZP9GhhuAc) | R05 MIT | 낮음 | 작음 |
| AGENTS.md·SKILL.md 초안 | 개발자·고급 | 짧은 지침 파일, 또는 이름과 "언제 쓰는지" 설명이 있는 스킬 뼈대를 만듭니다. | [R12](https://github.com/anthropics/skills), [R17](https://github.com/github/awesome-copilot) | Apache·MIT(재작성) | 낮음 | 작음 |

**템플릿 형식도 함께 바꾸면 좋습니다.**

1. 프론트매터에 `audience`(대상), `techniques`(쓰인 기법), `mode`(한 번 또는 대화형)를 추가합니다. `techniques`는 관련 레슨으로 가는 링크 칩으로 보여 줍니다.
2. 튜터, 면접, 함께 쓰기 같은 대화형 템플릿에는 "이어서 보낼 말" 목록을 붙입니다.
3. 템플릿마다 **"왜 이렇게 썼나"** 섹션을 넣어 줄마다 어떤 기법인지 1~2줄로 설명합니다. 템플릿 모음과 학습 사이트를 이어 주는 장치가 됩니다. 근거는 [S19](https://fishpoint.tistory.com)(아이디어만)와 [S02](https://www.promptingguide.ai)의 카드 구조입니다.
4. 같은 작업의 초급판과 중급판을 짝지어 레벨 사다리를 만듭니다. 예를 들어 promo-copy(초급)와 카피 3문항 점검(중급)을 연결합니다.

### 3-3. 기존 템플릿 개선

| 대상 | 문제 | 고치는 방법 | 출처 | 우선순위 | 노력 |
|---|---|---|---|---|---|
| summarize-long-doc, report-one-page, meeting-minutes | 지시가 자료 위에만 있어서 자료가 길면 지시가 묻힙니다. | `</자료>` 뒤에 "위 순서와 형식을 지켜 줘" 한 줄을 다시 적습니다. | [S03](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/overview), [S08](https://cloud.google.com/discover/what-is-prompt-engineering), [R03](https://github.com/microsoft/generative-ai-for-beginners) | 높음 | 작음 |
| business-plan-draft, blog-draft, apology-email | 정보가 모자라도 바로 써 버립니다. | "모르는 게 있으면 쓰기 전에 3개까지 먼저 물어봐 줘" 선택지를 넣습니다. 기존 "확인 필요"와 함께 둡니다. | [V06](https://www.youtube.com/watch?v=KCc5xTbLBKY), [R05](https://github.com/nidhinjs/prompt-master) | 높음 | 작음 |
| report-one-page, exam-questions, excel-formula | 자기 검토 단계가 없습니다. | 끝에 "보내기 전에 ○○를 스스로 점검해 줘"를 넣습니다. | [R03](https://github.com/microsoft/generative-ai-for-beginners), [S03](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/overview) | 높음 | 작음 |
| promo-copy | "부풀리지 마"는 금지만 있고 대신 할 일이 없습니다. | "효과는 숫자나 사실(재료, 시간 등)로 보여 줘"처럼 할 일로 바꿉니다. | [S01](https://www.promptingguide.ai/kr), [S03](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/overview), [S20](https://winspec.co.kr/community/lecture/137145333) | 중간 | 작음 |
| promo-copy, blog-draft | 말투 지정이 "친근하게" 같은 형용사뿐입니다. | 선택 칸 `<내 글 샘플>`을 넣고 "내용은 가져오지 말고 말투와 길이만 참고"라고 적습니다. | [V06](https://www.youtube.com/watch?v=KCc5xTbLBKY), [R06](https://github.com/blader/humanizer) | 중간 | 작음 |
| blog-draft, apology-email | 목적(왜)이 없습니다. | blog-draft에 `{{goal}}`(검색 유입, 구매 유도, 기록 등), apology-email에 `{{relationship}}`(관계와 심각도)을 넣습니다. | [V04](https://www.youtube.com/watch?v=3EchTw4UVs8), [V07](https://www.youtube.com/watch?v=NDVAXNHUlio) | 중간 | 작음 |
| exam-questions | 정답이 틀려도 걸러 낼 장치가 없습니다. | 선택 칸 `<교재 내용>`을 넣고, 정답을 다시 풀어 확인한 뒤 확신이 없으면 그 문제를 빼게 합니다. | [S05](https://github.com/anthropics/prompt-eng-interactive-tutorial), [S10](https://learnprompting.org) | 중간 | 작음 |
| excel-formula | 검산 방법이 없습니다. | 선택 칸 `{{sample}}`(머리글과 2~3행)을 넣고 샘플로 계산한 결과를 같이 보여 달라고 합니다. | [R18](https://github.com/addyosmani/agent-skills), [R13](https://github.com/alirezarezvani/claude-skills) | 중간 | 작음 |
| explain-concept | 내가 이미 아는 것을 반영하지 못합니다. | 선택 칸 `{{known}}`을 넣고, 확인 질문의 정답은 내가 답한 뒤 알려 주는 선택지를 줍니다. | [V03](https://www.youtube.com/watch?v=SEAEybUwFGo), [R16](https://github.com/hesreallyhim/awesome-claude-code) | 낮음 | 작음 |
| travel-itinerary | 운영 시간과 가격은 학습 시점 이후 바뀝니다. | "검색할 수 있으면 확인하고 출처 링크를 달아 줘. 못 하면 (추정)으로 표시"를 넣습니다. | [V06](https://www.youtube.com/watch?v=KCc5xTbLBKY) | 낮음 | 작음 |
| meeting-minutes, report-one-page | 결정 사항에 근거가 없습니다. | 결정마다 원문에서 짧게 인용하는 칸을 추가합니다. | [S03](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/overview), [S05](https://github.com/anthropics/prompt-eng-interactive-tutorial) | 낮음 | 작음 |
| weekly-meal-plan | 구조가 좋습니다. | 공통 항목만 적용하고, 알레르기 안전 문구는 그대로 둡니다. | - | 낮음 | 작음 |

### 3-4. 강의와 가이드

#### 초급 보강 (지금 10강)

| 강 | 바꿀 점 | 출처 | 우선순위 | 노력 |
|---|---|---|---|---|
| 03 구체적으로 묻기 | 4요소(무엇을, 누구에게, 형식, 얼마나) 앞에 **"왜(목적)"**를 넣어 5요소로 만듭니다. "간략히"를 "3문장 이하"로 바꾸는 퀴즈를 추가합니다. | [V04](https://www.youtube.com/watch?v=3EchTw4UVs8), [V07](https://www.youtube.com/watch?v=NDVAXNHUlio), [S08](https://cloud.google.com/discover/what-is-prompt-engineering) | 높음 | 작음 |
| 04 역할과 목적 | 지금은 역할을 먼저, 크게 다룹니다. "20년 차 은행 직원" 예시는 역할이 정확도를 높이는 것처럼 읽힙니다. **목적과 상황을 중심에 두고**, 역할은 말투와 관점을 바꾸는 선택 사항으로 낮춥니다. `prompt-basics` 2절과 점검표의 "너는 여행 가이드야"도 같이 고칩니다. | [V06](https://www.youtube.com/watch?v=KCc5xTbLBKY), [V19](https://www.youtube.com/watch?v=T9aRN5JkmL8), [S10](https://learnprompting.org) | 높음 | 작음 |
| 05 형식 | "하지 마"를 "~해 줘"로 바꾸는 전후 퀴즈를 넣습니다. 예: "어려운 말 쓰지 마" → "중학생이 아는 말로". | [S01](https://www.promptingguide.ai/kr), [S03](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/overview) | 중간 | 작음 |
| 06 예시 | 예시의 내용은 베끼지 말고 말투와 길이만 따라 하라고 적기, 예시 구간 표시하기, 예시끼리 서로 다르게 하기를 추가합니다. | [V06](https://www.youtube.com/watch?v=KCc5xTbLBKY), [S04](https://developers.openai.com/api/docs/guides/prompt-engineering) | 중간 | 작음 |
| 07 대화로 다듬기 | 대화가 길면 답이 나빠질 수 있다고 알려 주고, "새 창으로 넘어갈 때" 체크리스트를 넣습니다. **"AI가 먼저 묻게 하기"를 여기에 합치거나 바로 뒤에 새 강으로 둡니다.** | [V16](https://www.youtube.com/watch?v=BwXremQ-i6I), [V02](https://www.youtube.com/watch?v=sZOtktEt63c), [V07](https://www.youtube.com/watch?v=NDVAXNHUlio) | 높음 | 중간 |
| 09 환각 | "모르면 모른다고 해도 돼" 출구 문구, 없는 주제로 물어 지어내는 순간을 보는 실습, **아첨 막기(중립 질문)**를 추가합니다. | [R03](https://github.com/microsoft/generative-ai-for-beginners), [V08](https://www.youtube.com/watch?v=GlvOHXJT_gI), [V14](https://www.youtube.com/watch?v=8ib4Qnh2HFE) | 높음 | 중간 |
| 10 마무리 | 자가 점검 체크리스트(목적, 대상, 형식, 분량, 예시, 출구 문구)와 **"예전 팁 vs 지금"** 카드를 넣습니다. | [R03](https://github.com/microsoft/generative-ai-for-beginners), [V06](https://www.youtube.com/watch?v=KCc5xTbLBKY), [V01](https://www.youtube.com/watch?v=pGByFXOtAh8)(2024년 팁 대조용) | 높음 | 작음 |
| 새 강 A (03 앞) | **"쓰기 전 30초: 내 진짜 문제 정하기."** 목표, 제약, 성공 기준을 한 줄씩 적어 봅니다. | [V02](https://www.youtube.com/watch?v=sZOtktEt63c), [V05](https://www.youtube.com/watch?v=hLFnGFYJ3vs) | 중간 | 중간 |
| 새 강 B (07 뒤) | **"막막할 때 AI가 먼저 질문하게 하기."** 질문은 한 번에 하나, 추측을 함께, 요약을 확인하기 전에는 멈추게 합니다. | [V07](https://www.youtube.com/watch?v=NDVAXNHUlio), [R18](https://github.com/addyosmani/agent-skills), [V11](https://www.youtube.com/watch?v=_ZvnD73m40o) 댓글 팁 | 높음 | 중간 |
| 용어집 "추론" | "추론 모델에는 '단계별로 생각해'를 쓸 필요가 없다"는 한 줄을 넣습니다. | [S04](https://developers.openai.com/api/docs/guides/prompt-engineering), [R05](https://github.com/nidhinjs/prompt-master) | 중간 | 작음 |
| `prompt-advanced` 3절 | "하지 말 것도 따로 적어 두면 잘 지켜요"를 "하지 말 것과 대신 할 일, 그 이유"로 고칩니다. | [S03](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/overview), [V06](https://www.youtube.com/watch?v=KCc5xTbLBKY) | 중간 | 작음 |

#### 중급 트랙 개요: "일에 쓰는 프롬프트"

지금 중급 목차(메일, 회의록, 엑셀, GPTs, 리서치)는 기능 위주입니다. 이 주제들은 실습 소재로 남기고, 강의 뼈대는 기법으로 바꾸기를 권합니다. **우선순위 높음, 노력 큼.**

| # | 강의 | 핵심 | 출처 |
|---|---|---|---|
| 1 | 재료와 지시 나누기 | 자료를 태그로 감싸고, 긴 자료는 위에, 질문은 아래에 둡니다. | [S03](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/overview), [S08](https://cloud.google.com/discover/what-is-prompt-engineering) |
| 2 | 프롬프트 뼈대 7칸 | 목표, 맥락, 지시, 제약, 형식, 예시, 마무리 재강조를 조립하고 필요 없는 칸은 뺍니다. | [S20](https://winspec.co.kr/community/lecture/137145333), [V13](https://www.youtube.com/watch?v=ysPbXH0LpIE) |
| 3 | 큰 일은 단계로(체이닝) | 추출, 개요, 작성으로 나눕니다. 단계마다 정확도가 조금씩 떨어지면 끝에서는 크게 떨어진다는 점을 보여 줍니다. | [V20](https://www.youtube.com/watch?v=k1njvbBmfsw), [S17](https://www.promptquorum.com/ko/prompt-engineering), [R09](https://github.com/dair-ai/Prompt-Engineering-Guide) |
| 4 | 스스로 검토하게 하기 | 개선점은 N개로 제한하고 "다 맞으면 원본 그대로"라는 출구도 줍니다. | [R03](https://github.com/microsoft/generative-ai-for-beginners), [S05](https://github.com/anthropics/prompt-eng-interactive-tutorial) |
| 5 | 아첨 막기와 루브릭 평가 | 답을 유도하는 질문을 중립으로 바꾸고, 평가 기준표로 비평받습니다. | [V14](https://www.youtube.com/watch?v=8ib4Qnh2HFE), [R19](https://github.com/garrytan/gstack) |
| 6 | 검증 요청 습관 | 출처, 반대 근거, 실패 조건을 묻고, 내 생각을 먼저 말한 뒤 비판받습니다. | [V02](https://www.youtube.com/watch?v=sZOtktEt63c), [R12](https://github.com/anthropics/skills) |
| 7 | 긴 대화와 맥락 관리 | 확정된 결정만 요약해 새 창으로 넘기고, 대화가 망가지는 4가지 유형을 압니다. | [V16](https://www.youtube.com/watch?v=BwXremQ-i6I), [V10](https://www.youtube.com/watch?v=BBPQYtR7oUk) |
| 8 | 나만의 GPTs·Gem·프로젝트 | 자주 하는 일을 지시문으로 고정하고, 내 소개와 선호를 담은 맥락 파일을 재사용합니다. 비밀번호 같은 정보는 넣지 않습니다. | [S08](https://cloud.google.com/discover/what-is-prompt-engineering), [R14](https://github.com/coreyhaines31/marketingskills) |
| 9 | 도구마다 다르게 쓰기 | 추론 모델, 일반 모델, 이미지 AI의 차이와 추론 수준 설정을 다룹니다. | [R05](https://github.com/nidhinjs/prompt-master), [S04](https://developers.openai.com/api/docs/guides/prompt-engineering) |
| 10 | AI 티 지우기 | AI 특유의 문체를 찾고 내 글 샘플에 맞춥니다. | [R06](https://github.com/blader/humanizer), [R11](https://github.com/langgptai/LangGPT) |

#### 고급 트랙 개요: "프롬프트를 설계하고 재사용하기"

지금 고급 목차(API, 자동화, MCP, 바이브코딩)는 유지하고, 그 앞에 설계와 평가 강의를 둡니다. **우선순위 중간, 노력 큼.**

| # | 강의 | 핵심 | 출처 |
|---|---|---|---|
| 1 | 프롬프트 개선 루프 | 테스트 입력 3~5개로 기존안과 개선안을 비교하고, 한 번에 하나만 바꿉니다. | [R10](https://github.com/NirDiamant/Prompt_Engineering)(순서만), [R11](https://github.com/langgptai/LangGPT), [S06](https://github.com/anthropics/courses) |
| 2 | 엣지케이스와 스트레스 테스트 | 빈 입력, 오타, 모순된 지시("최대 30단어로, 자세히")를 점검합니다. | [R30](https://github.com/maruhan12-max/AI-Compliance-Failure-Patterns)(아이디어만), [V19](https://www.youtube.com/watch?v=T9aRN5JkmL8) |
| 3 | AI를 채점관으로 | 점수 기준이 있는 루브릭을 쓰고 위치·길이 편향을 막습니다. | [R23](https://github.com/promptfoo/promptfoo), [V20](https://www.youtube.com/watch?v=k1njvbBmfsw) |
| 4 | 실패 사례로 고치기 | 틀린 출력, 기대 답, 원인을 적고 고칩니다. 몇 줄만 고칠지 뼈대를 바꿀지 구분합니다. | [R26](https://github.com/gepa-ai/gepa), [R11](https://github.com/langgptai/LangGPT) |
| 5 | 스킬 만들기 | "무엇을, 언제 쓰는지" 설명을 쓰고 단계적 공개 구조를 익힙니다. 기존 `skills.mdx`와 연결합니다. | [R12](https://github.com/anthropics/skills), [V18](https://www.youtube.com/watch?v=CEvIs9y1uog) |
| 6 | 에이전트에게 일 맡기기 | 에이전트가 필요한지 4가지 질문으로 판단하고, 범위와 멈출 조건을 정합니다. | [V17](https://www.youtube.com/watch?v=XSZP9GhhuAc), [R05](https://github.com/nidhinjs/prompt-master) |
| 7 | CLAUDE.md·AGENTS.md 쓰기 | 무엇을·왜·어떻게만 짧게 쓰고, "애매하면 먼저 질문" 같은 조건부 규칙을 넣습니다. | [R16](https://github.com/hesreallyhim/awesome-claude-code)(링크만), [R18](https://github.com/addyosmani/agent-skills), [V07](https://www.youtube.com/watch?v=NDVAXNHUlio) |
| 8 | 프롬프트 인젝션 기초 | 붙여 넣은 문서는 데이터로만 다룹니다. 금지어 목록 방식이 왜 쉽게 뚫리는지 봅니다. | [R09](https://github.com/dair-ai/Prompt-Engineering-Guide), [S02](https://www.promptingguide.ai) |
| 9~12 | API, 자동화, MCP, 비용·보안 | 기존 계획을 유지합니다. | - |

#### 전문가 트랙 개요 (신설 제안)

**우선순위 낮음, 노력 큼.** 초급·중급을 먼저 채운 뒤 진행하기를 권합니다.

| # | 강의 | 핵심 | 출처 |
|---|---|---|---|
| 1 | 컨텍스트 엔지니어링 | 컨텍스트 구성 요소와 넣기·고르기·줄이기·분리하기를 배웁니다. | [V10](https://www.youtube.com/watch?v=BBPQYtR7oUk), [S12](https://manus.im/blog/Context-Engineering-for-AI-Agents-Lessons-from-Building-Manus), [S13](https://www.promptingguide.ai/agents/context-engineering) |
| 2 | 실제 시스템 프롬프트 해부 | 원문은 복사하지 않고 구조만 우리 말로 설명합니다. | [R24](https://github.com/Piebald-AI/claude-code-system-prompts)(구조만), [R22](https://github.com/asgeirtj/system_prompts_leaks)(링크만) |
| 3 | 반복 작업 루프 설계 | 주기, 상태, 멈출 조건, 사람 확인을 정합니다. | [R01](https://github.com/f/prompts.chat), [R14](https://github.com/coreyhaines31/marketingskills) |
| 4 | 여러 에이전트와 적대적 검토 | 감독자, 파이프라인 등 구조를 고르고, 주장 없이 산출물만 넘겨 반박하게 합니다. | [R13](https://github.com/alirezarezvani/claude-skills), [R18](https://github.com/addyosmani/agent-skills), [R15](https://github.com/pbakaus/impeccable) |
| 5 | 프롬프트 관리 체계 | 버전, 기준 데이터, 회귀 테스트, "그냥 요청보다 못하면 삭제"하는 평가 문화를 다룹니다. | [R19](https://github.com/garrytan/gstack), [R13](https://github.com/alirezarezvani/claude-skills) |
| 6 | 자동 프롬프트 최적화 입문 | 학습용과 검증용 데이터 분리, 평가 예산을 다룹니다. | [R26](https://github.com/gepa-ai/gepa) |

#### 효과가 좋았던 수업 방식

1. **한 과제 사다리**: 같은 과제를 한 단계씩 개선해 보여 줍니다. 지금의 전후 비교 대화를 3~4단계 스테퍼로 넓히면 됩니다. ([V01](https://www.youtube.com/watch?v=pGByFXOtAh8), [V13](https://www.youtube.com/watch?v=ysPbXH0LpIE), [S09](https://www.ibm.com/think/prompt-engineering), [R20](https://github.com/wshobson/agents))
2. **고쳐서 통과시키는 문제**: 객관식에 더해 "이 프롬프트를 고쳐서 조건을 맞춰라" 형식을 넣습니다. ([S05](https://github.com/anthropics/prompt-eng-interactive-tutorial), 아이디어만)
3. **나쁜 패턴 사전**: 패턴마다 원인, 고치기 전, 고친 후를 붙인 중급 참고 페이지입니다. ([R05](https://github.com/nidhinjs/prompt-master), [R06](https://github.com/blader/humanizer))
4. **레벨 진단 퀴즈 5문항**: 코스를 시작하기 전에 레벨을 알려 줍니다. ([R16](https://github.com/hesreallyhim/awesome-claude-code)에서 링크된 claude-howto, [V12](https://www.youtube.com/watch?v=p09yRj47kNM))
5. **유효기간 배지**: 모델 세대에 따라 달라지는 팁에 확인일과 "추론 모델에서는 다름" 배지를 붙입니다. 이미 있는 `lastVerified`를 본문 배지로 보여 주면 됩니다. ([S03](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/overview))

### 3-5. 스킬 카탈로그

`skills.json`의 `lastVerified`는 2026-10-30이라 숫자가 대부분 오래됐습니다.

#### 추가 후보

| 스킬 | 하는 일 | 출처 | 라이선스 | 레벨·카테고리 | 우선순위 | 노력 |
|---|---|---|---|---|---|---|
| doc-coauthoring | 맥락 쏟기 → 번호 질문 → 섹션별 후보 고르기 → 새 대화로 독자 테스트, 3단계로 문서를 함께 씁니다. | [R12](https://github.com/anthropics/skills) | 스킬 폴더별 LICENSE.txt, 대부분 Apache 2.0. 추가 전 직접 확인 필요 | 초~중급, 글쓰기·업무 | 높음 | 작음 |
| discernment-nudge | 답 뒤에 사실, 추론, 빠진 맥락에 관한 후속 질문 2~3개를 붙입니다. 초급 9강과 바로 연결됩니다. | [R12](https://github.com/anthropics/skills) | 위와 같음 | 초급, 조사·공부 | 높음 | 작음 |
| interview-me | 한 번에 하나씩 묻고 추측을 붙인 뒤, 목표·성공 기준·하지 않을 것을 정리해 확인받습니다. | [R18](https://github.com/addyosmani/agent-skills), [V07](https://www.youtube.com/watch?v=NDVAXNHUlio) | MIT | 초~중급, 업무·개발 | 높음 | 작음 |
| copywriting 또는 product-marketing | 입력을 먼저 진단하고, 카피를 세 가지 질문으로 점검하고, 근거 없는 주장은 표시합니다. | [R14](https://github.com/coreyhaines31/marketingskills) | MIT | 초~중급, 마케팅(신설) | 중간 | 작음 |
| skill-creator | 스킬 설명 쓰는 법을 안내하고 스킬 사용 전후를 비교 평가합니다. `skills.mdx` 4절과 짝입니다. | [R12](https://github.com/anthropics/skills) | Apache 2.0(확인 필요) | 중급, 개발 | 중간 | 작음 |
| impeccable | 막연한 디자인 요청을 이름 붙은 명령으로 바꿔 지정한 요소에만 적용합니다. | [R15](https://github.com/pbakaus/impeccable) | Apache-2.0 | 중급~전문가, 개발 | 낮음 | 중간 |
| gstack office-hours | 아이디어의 전제를 반박하고 설계 문서만 내놓습니다. | [R19](https://github.com/garrytan/gstack) | MIT | 고급 | 낮음 | 중간 |

- **impeccable 주의**: 실행 파일과 훅에 의존하고, 카탈로그의 `taste-skill`과 겹칩니다. 이번 조사에서 두 스킬을 비교하지는 않았습니다.
- **gstack 주의**: 기본 설치가 10개 묶음이고 settings.json에 훅을 등록합니다. 넣는다면 "설치 전에 무엇이 바뀌는지 확인" 경고를 달아야 합니다.
- **넣지 않을 것**:
  - grill-me: interview-me와 겹칩니다.
  - wshobson/agents: 품질이 낮고 유료 상품과 얽혀 있습니다.
  - awesome-copilot: Copilot 중심입니다.
  - gepa: 개발자용 프레임워크입니다.
  - prompt-optimizer: AGPL 도구라 템플릿 문구를 복사하면 안 됩니다.

#### 기존 항목 손질

| 항목 | 문제 | 제안 | 출처 | 우선순위 | 노력 |
|---|---|---|---|---|---|
| content-research-writer (Composio) | 원 저장소가 약 5개월간 커밋이 없고 루트 LICENSE가 없습니다. 본문이 길고 무겁습니다. | doc-coauthoring으로 교체합니다. | [R07](https://github.com/ComposioHQ/awesome-claude-skills) | 높음 | 작음 |
| file-organizer (Composio) | 파일을 옮기거나 지울 수 있는 작업인데 유지보수와 라이선스 상태가 위와 같습니다. | 내리거나 "실행 전 백업, 삭제는 직접 확인" 경고를 넣습니다. | [R07](https://github.com/ComposioHQ/awesome-claude-skills) | 높음 | 작음 |
| meeting-insights-analyzer (Composio) | 회의 녹취의 말버릇 분석이라 수요가 좁습니다. | 우선순위를 낮추고 meeting-minutes 템플릿으로 안내합니다. | [R07](https://github.com/ComposioHQ/awesome-claude-skills) | 낮음 | 작음 |
| tailored-resume-generator (Composio) | 같은 저장소 문제가 있습니다. | 유지하되 라이선스를 "확인 불가"로 표기합니다. | [R07](https://github.com/ComposioHQ/awesome-claude-skills) | 낮음 | 작음 |
| humanizer | 품질은 좋지만 영어 패턴 26개 기준이라 한국어 글에는 효과가 제한됩니다. | 유지합니다. 한국어 대안은 따로 조사가 필요합니다. | [R06](https://github.com/blader/humanizer) | 낮음 | 작음 |
| prompt-master | README와 SKILL.md 버전이 다르고, 모델 이름별 안내가 금방 낡습니다. | 유지하고 버전을 갱신합니다. "모델명 안내는 낡을 수 있음"을 소개에 넣습니다. | [R05](https://github.com/nidhinjs/prompt-master) | 낮음 | 작음 |

**JSON 정리**

- `licenses` 맵에 두 항목을 추가합니다.
  - `anthropics/skills`: 스킬별 Apache 2.0
  - `ComposioHQ/awesome-claude-skills`: 루트 LICENSE 없음
- `stars`를 갱신합니다.

| 저장소 | 기존 | 갱신 |
|---|---|---|
| humanizer | 62,454 | 77,391 |
| agent-skills | 111,808 | 122,897 |
| anthropics/skills | 184,857 | 204,810 |
| alirezarezvani | 28,994 | 30,950 |
| Composio | 78,303 | 약 81.1k |
| prompt-master | 15,263 | 약 16.6k |

---

## 4. 출처 목록

- 레벨: 초 = 초급, 중 = 중급, 고 = 고급, 전 = 전문가
- 상태: 읽음 = 끝까지 읽음, 일부 = 일부만 읽음, 막힘 = 읽지 못함

### 4-1. 영상 20편

| # | 제목 | URL | 언어 | 레벨 | 상태 | 한 줄 요점 |
|---|---|---|---|---|---|---|
| V01 | 챗GPT 실력자 되는 법: 프롬프트 엔지니어링 기술 5가지 (커리어해커 알렉스, 2024) | https://www.youtube.com/watch?v=pGByFXOtAh8 | ko | 초 | 읽음 | 한 과제를 기법별로 한 단계씩 개선하는 구성이 좋지만, CoT·칭찬 같은 2024년 팁은 낡았다. |
| V02 | AI 답의 질을 결정하는 프롬프트 5원칙 (독서연구소, 2026) | https://www.youtube.com/watch?v=sZOtktEt63c | ko | 초 | 읽음 | 마법 문구는 끝났고 문제 정의, 아첨 방지, 검증 요청이 더 중요해졌다. |
| V03 | AI전문가 강수진박사의 진짜 AI 활용하는 법 (EBS 클래스e) | https://www.youtube.com/watch?v=SEAEybUwFGo | ko | 초 | 읽음 | 모르는 부분은 먼저 묻게 하고, 한국어는 주어와 목적어를 살려 쓰라. |
| V04 | 1% 실리콘밸리 개발자의 프롬프트 작성법 (커리어해커 알렉스, 2026) | https://www.youtube.com/watch?v=3EchTw4UVs8 | ko | 초 | 읽음 | 왜·무엇을·어떻게 세 가지를 말로 길게 전하라. 다만 광고 영상이다. |
| V05 | 프롬프트 엔지니어링은 끝났습니다 (커리어해커 알렉스, 2026) | https://www.youtube.com/watch?v=hLFnGFYJ3vs | ko | 중 | 읽음 | 문장 다듬기보다 의도와 "왜 지금"을 전하고 대화 기록을 쌓으라. 구체적인 방법은 없다. |
| V06 | 2026 클로드 공식 프롬프트 작성법 (첫코드) | https://www.youtube.com/watch?v=KCc5xTbLBKY | ko | 초 | 읽음 | 예전 팁을 지금 권장 표현으로 바꾸는 법을 보여 준다. "예전 팁 vs 지금" 레슨의 핵심 근거. |
| V07 | AI한테 내 의도를 완벽하게 전하는 기술 (허드의 AI딸깍) | https://www.youtube.com/watch?v=NDVAXNHUlio | ko | 중 | 읽음 | 무엇만 말하지 말고 왜를 말하고, AI가 먼저 질문하게 하라. |
| V08 | 환각 줄이고, SW 서비스까지 만들 수 있는 프롬프팅은? (티타임즈TV, 2024) | https://www.youtube.com/watch?v=GlvOHXJT_gI | ko | 초~고 | 읽음 | 사실과 견해를 나눠 답하게 하면 도움이 되지만, 그것이 사실 검증은 아니다. |
| V09 | Prompt Engineering에 대한 모든 기법 소개 (구글 백서, 10X AI Club) | https://www.youtube.com/watch?v=EZqY_mnHfTI | ko | 초~중 | 일부 | 구글 백서 요약. 예시 3~5개, 긍정형 지시, 시도 기록표를 권한다. |
| V10 | 컨텍스트 엔지니어링 완벽 가이드 (Google Cloud Tech, 2026) | https://www.youtube.com/watch?v=BBPQYtR7oUk | ko(더빙) | 중 | 읽음 | 맥락이 망가지는 4가지 유형과 맥락의 7가지 구성 요소. |
| V11 | Prompt Engineering Tutorial (freeCodeCamp, 2023) | https://www.youtube.com/watch?v=_ZvnD73m40o | en | 초 | 읽음 | 회화 튜터 롤플레이 구조가 쓸 만하다. 2023년 기준이라 낡은 부분이 있다. |
| V12 | Google's 9 Hour AI Prompt Engineering Course In 20 Minutes (Tina Huang) | https://www.youtube.com/watch?v=p09yRj47kNM | en | 초 | 읽음 | 과제·맥락·참고·평가·반복 5단계와, 결과가 별로일 때 쓰는 개선법 4가지. |
| V13 | Prompting 101 (Anthropic, Code w/ Claude) | https://www.youtube.com/watch?v=ysPbXH0LpIE | en | 중 | 일부 | 보험 서류 프롬프트를 V1에서 V4까지 개선하며 골격을 보여 준다. 화면은 확인하지 못했다. |
| V14 | Full AI Prompting Course with Andrew Ng (2026) | https://www.youtube.com/watch?v=8ib4Qnh2HFE | en | 초~중 | 일부 | 중립 질문과 루브릭으로 아첨을 막고, 개요→비평→초안 순서로 쓰라. |
| V15 | Context Engineering vs. Prompt Engineering (IBM Technology) | https://www.youtube.com/watch?v=vD0E3EUb8-8 | en | 초 | 읽음 | 프롬프트는 지시문이고, 컨텍스트는 모델이 보는 전부다. |
| V16 | Context Engineering for AI Agents: 4 Failure Modes (IBM, 2026) | https://www.youtube.com/watch?v=BwXremQ-i6I | en | 중 | 읽음 | 맥락이 길수록 덜 믿을 만해진다. 해법은 검증, 요약, 선별, 정리. |
| V17 | Prompting for Agents (Anthropic, Code w/ Claude) | https://www.youtube.com/watch?v=XSZP9GhhuAc | en | 중~고 | 읽음 | 에이전트가 필요한지 판단하고, 멈출 조건과 작은 평가를 갖추라. 최신 모델에는 예시와 CoT 효과가 작다. |
| V18 | Don't Build Agents, Build Skills Instead (Anthropic) | https://www.youtube.com/watch?v=CEvIs9y1uog | en | 중 | 읽음 | 반복하는 프롬프트는 스킬 폴더로 묶고 필요할 때만 불러오라. |
| V19 | AI prompt engineering: A deep dive (Anthropic, 2024) | https://www.youtube.com/watch?v=T9aRN5JkmL8 | en | 중 | 일부 | 역할극 대신 상황을 솔직히 설명하고, 실행 전에 프롬프트를 먼저 비평받으라. |
| V20 | Stanford CS230 Lecture 8: Agents, Prompts, and RAG (2025) | https://www.youtube.com/watch?v=k1njvbBmfsw | en | 중 | 일부 | 체이닝은 디버깅이 쉽고, AI 채점관에는 편향 방지 문구가 필요하다. |

### 4-2. 영상에서 나온 GitHub 저장소

| 제목 | URL | 언어 | 레벨 | 상태 | 한 줄 요점 |
|---|---|---|---|---|---|
| addyosmani/agent-skills (영상 07 설명란·고정 댓글) | https://github.com/addyosmani/agent-skills | en | 중급~고급 | 읽음 (저장소 18번과 같아 R18에서 분석) | 나머지 19편에는 GitHub 링크가 없었다. |

### 4-3. 저장소 30곳

| # | 제목 | URL | 언어 | 레벨 | 상태 | 한 줄 요점 |
|---|---|---|---|---|---|---|
| R01 | f/prompts.chat | https://github.com/f/prompts.chat | en(ko 번역) | 초~전 | 일부 | CC0 프롬프트 모음과 초급~전문가 커리큘럼. 레슨 UI 참고용. |
| R02 | rockbenben/ChatGPT-Shortcut | https://github.com/rockbenben/ChatGPT-Shortcut | en(ko 포함) | 초 | 일부 | 태그 분류와 원클릭 복사 UX는 참고할 만하고, 프롬프트는 2023년식. |
| R03 | microsoft/generative-ai-for-beginners | https://github.com/microsoft/generative-ai-for-beginners | en | 초~중 | 일부 | 출구 문구, 자기 개선, 지어내기 체험 실습이 초급 9강 보강에 좋다. |
| R04 | linshenkx/prompt-optimizer | https://github.com/linshenkx/prompt-optimizer | en/zh | 중~고 | 읽음 | "실행하지 말고 고치기만" 설계와 평가 루브릭. AGPL이라 아이디어만. |
| R05 | nidhinjs/prompt-master | https://github.com/nidhinjs/prompt-master | en | 초~전 | 읽음 | 나쁜 프롬프트 패턴 37개, 질문 최대 3개, 에이전트 멈출 조건. |
| R06 | blader/humanizer | https://github.com/blader/humanizer | en | 중~고 | 읽음 | AI 티 26가지 패턴과 고치기 전후 예시. 영어 기준. |
| R07 | ComposioHQ/awesome-claude-skills | https://github.com/ComposioHQ/awesome-claude-skills | en | 초~고 | 읽음 | 스킬 구조 설명은 좋지만 루트 LICENSE가 없고 약 5개월째 커밋이 없다. |
| R08 | YouMind-OpenLab/awesome-nano-banana-pro-prompts | https://github.com/YouMind-OpenLab/awesome-nano-banana-pro-prompts | en | 초~고 | 일부 | 이미지 프롬프트 기법(섹션형 스펙, 제외 목록). 개별 권리가 불명확하다. |
| R09 | dair-ai/Prompt-Engineering-Guide | https://github.com/dair-ai/Prompt-Engineering-Guide | en | 초~전 | 읽음 | 초급~고급 순서가 잘 잡힌 커리큘럼 뼈대. 예시는 낡았다. |
| R10 | NirDiamant/Prompt_Engineering | https://github.com/NirDiamant/Prompt_Engineering | en | 초~고 | 읽음 | 기법 22개를 학습 순서로 정리. 비상업 라이선스라 순서만 참고. |
| R11 | langgptai/LangGPT | https://github.com/langgptai/LangGPT | zh/en | 초~전 | 읽음 | 구조화 템플릿과 결과 중심 5단계 설계법. 스스로 한계도 인정한다. |
| R12 | anthropics/skills | https://github.com/anthropics/skills | en | 초~전 | 읽음 | doc-coauthoring과 discernment-nudge가 카탈로그 추가 1순위. |
| R13 | alirezarezvani/claude-skills | https://github.com/alirezarezvani/claude-skills | en | 중~전 | 일부 | "지시 대신 성공 기준 주기"와 프롬프트 관리 체계. |
| R14 | coreyhaines31/marketingskills | https://github.com/coreyhaines31/marketingskills | en | 초~전 | 일부 | 맥락 파일 재사용, 카피 3문항 점검, 근거 없는 주장 표시. |
| R15 | pbakaus/impeccable | https://github.com/pbakaus/impeccable | en | 중~전 | 일부 | 막연한 요청을 "명령 + 좁은 대상"으로 바꾸기. 초보에게는 무겁다. |
| R16 | hesreallyhim/awesome-claude-code | https://github.com/hesreallyhim/awesome-claude-code | en | 초~전 | 읽음 | 좋은 링크 목록. CC BY-NC-ND라 링크만 가능하다. |
| R17 | github/awesome-copilot | https://github.com/github/awesome-copilot | en | 초~전 | 읽음 | 프롬프트 점검기 구조와 자기 비평 루프. Copilot 중심이다. |
| R18 | addyosmani/agent-skills | https://github.com/addyosmani/agent-skills | en | 초~전 | 읽음 | interview-me, 가정 먼저 밝히기, 재현 먼저 고치기. |
| R19 | garrytan/gstack | https://github.com/garrytan/gstack | en | 중~전 | 읽음 | 아첨 금지 규칙과 "그냥 요청보다 못하면 삭제"하는 평가 문화. |
| R20 | wshobson/agents | https://github.com/wshobson/agents | en | 중~고 | 일부 | 요약 과제 4단 사다리는 좋지만 에이전트 파일 품질은 낮다. |
| R21 | x1xhlol/system-prompts-and-models-of-ai-tools | https://github.com/x1xhlol/system-prompts-and-models-of-ai-tools | en | 고~전 | 읽음 | 유출 시스템 프롬프트 모음. 재배포 부적절, 광고 많음. 링크하지 않기를 권한다. |
| R22 | asgeirtj/system_prompts_leaks | https://github.com/asgeirtj/system_prompts_leaks | en | 고~전 | 읽음 | 벤더 시스템 프롬프트 원문 모음. 구조 분석과 링크만. |
| R23 | promptfoo/promptfoo | https://github.com/promptfoo/promptfoo | en | 중~전 | 읽음 | 테스트 케이스와 점수 기준 있는 AI 채점 루브릭. 평가 레슨의 근거. |
| R24 | Piebald-AI/claude-code-system-prompts | https://github.com/Piebald-AI/claude-code-system-prompts | en | 중~전 | 일부 | 제약을 앞뒤로 반복하고 출력 형식을 고정하는 구조. 본문은 Anthropic 텍스트. |
| R25 | humanlayer/12-factor-agents | https://github.com/humanlayer/12-factor-agents | en | 중~고 | 일부 | 프롬프트와 맥락을 직접 소유하라는 에이전트 설계 원칙. CC BY-SA. |
| R26 | gepa-ai/gepa | https://github.com/gepa-ai/gepa | en | 고~전 | 일부 | 실패 기록을 읽고 프롬프트를 고치는 자동 최적화. |
| R27 | lim-hyo-jeong/Wanted-Pre-Onboarding-AI-2407 | https://github.com/lim-hyo-jeong/Wanted-Pre-Onboarding-AI-2407 | ko | 초~고 | 일부 | 한국어 강의 자료. 라이선스가 없고 코드는 구형이다. |
| R28 | vibeworkers/geo-rewrite | https://github.com/vibeworkers/geo-rewrite | - | - | 막힘 | 브라우저 안전 검사로 접근이 차단되어 내용을 확인하지 못했다. |
| R29 | uxjoseph/quote-video-prompt | https://github.com/uxjoseph/quote-video-prompt | - | - | 막힘 | 브라우저 안전 검사로 접근이 차단되어 내용을 확인하지 못했다. |
| R30 | maruhan12-max/AI-Compliance-Failure-Patterns | https://github.com/maruhan12-max/AI-Compliance-Failure-Patterns | ko | 중~고 | 일부 | AI가 지시를 안 따르는 11가지 유형. 모순 지시 레슨 아이디어용. |

### 4-4. 사이트 20곳

| # | 제목 | URL | 언어 | 레벨 | 상태 | 한 줄 요점 |
|---|---|---|---|---|---|---|
| S01 | 프롬프트 엔지니어링 가이드 한국어판 (DAIR.AI) | https://www.promptingguide.ai/kr | ko | 초~고 | 읽음 | 4요소 구조와 "하지 마 대신 해라". 예시는 오래됐다. |
| S02 | Prompt Engineering Guide (DAIR.AI) | https://www.promptingguide.ai | en | 초~고 | 읽음 | 체이닝(근거 추출 후 답변)과 Prompt Hub 카드 형식. |
| S03 | Anthropic Prompt engineering overview | https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/overview | en | 중~고 | 일부 | 동료 테스트, 이유 설명, 긴 자료 배치, 과한 강조 줄이기. |
| S04 | OpenAI Prompt engineering guide | https://developers.openai.com/api/docs/guides/prompt-engineering | en | 초~고 | 일부 | 추론 모델에는 단계 지시를 빼고 목표와 제약을 간결하게. |
| S05 | Anthropic Prompt Engineering Interactive Tutorial | https://github.com/anthropics/prompt-eng-interactive-tutorial | en | 초~고 | 일부 | 고쳐서 채점기를 통과하는 연습문제 형식. 라이선스 파일이 없다. |
| S06 | Anthropic courses | https://github.com/anthropics/courses | en | 초~고 | 일부 | 테스트 → 초안 → 평가 → 개선 순환. 2026-09에 아카이브됨. |
| S07 | Google Gemini for Workspace Prompting Guide 101 (PDF) | https://services.google.com/fh/files/misc/gemini-for-google-workspace-prompting-guide-101.pdf | - | - | 막힘 | 404로 열리지 않았다. |
| S08 | Google Cloud: Prompt Engineering for AI Guide | https://cloud.google.com/discover/what-is-prompt-engineering | ko | 초~고 | 읽음 | 막연한 말을 숫자로 바꾸기, 끝에 다시 강조하기, 상태 점검표. |
| S09 | IBM: The 2026 Guide to Prompt Engineering | https://www.ibm.com/think/prompt-engineering | en | 초~중 | 일부 | 한 과제에 여러 기법을 적용해 비교하는 구성. |
| S10 | Learn Prompting | https://learnprompting.org | en | 초 | 읽음 | 역할 부여의 정확도 효과는 최신 모델에서 약하다고 스스로 밝힌다. |
| S11 | r/PromptEngineering | https://www.reddit.com/r/PromptEngineering/ | en | - | 막힘 | 브라우저 도구가 접근을 거부했다. |
| S12 | Manus: AI 에이전트를 위한 컨텍스트 엔지니어링 | https://manus.im/blog/Context-Engineering-for-AI-Agents-Lessons-from-Building-Manus | ko(원문 en) | 고 | 읽음 | 실패 흔적은 지우지 말고, 목표는 끝에 다시 적고, 예시는 다양하게. |
| S13 | Prompting Guide: Context Engineering for AI Agents | https://www.promptingguide.ai/agents/context-engineering | en | 중~고 | 일부 | 모호함 제거, 오류 처리, 과한 제약과 너무 적은 설명 모두 피하기. |
| S14 | Mastra: Context Engineering for AI Agents | https://mastra.ai/articles/context-engineering-for-ai-agents | en | - | 막힘 | 404. 대신 읽은 다른 글은 개발자용 동적 프롬프트 내용뿐이었다. |
| S15 | GeekNews topic 15160 | https://news.hada.io/topic?id=15160 | ko | - | 막힘 | 다른 글(DuckDB 릴리즈)이었다. 주소 오류로 보인다. |
| S16 | 스파르타클럽: 챗GPT 프롬프트 템플릿 100개 | https://spartacodingclub.kr/blog/chatgpt-prompt | - | - | 막힘 | 404. |
| S17 | PromptQuorum 프롬프트 엔지니어링 입문 | https://www.promptquorum.com/ko/prompt-engineering | ko | 초~중 | 일부 | 체이닝 단계마다 오류가 쌓인다는 설명. 수치 근거는 약하다. |
| S18 | 크크루쿠쿠 (sundryy.tistory.com) | https://sundryy.tistory.com | ko | 초~중 | 읽음 | dair-ai 가이드 번역 노트. CC BY-NC-ND라 아이디어만. |
| S19 | fishpoint Tistory - Prompt 사전 | https://fishpoint.tistory.com | ko | 초~중 | 일부 | 소크라테스식 튜터와 "왜 효과적인가" 설명 형식. CC BY-NC-ND. |
| S20 | 윈스펙: 프롬프트 엔지니어링 어떻게 시작할까? | https://winspec.co.kr/community/lecture/137145333 | ko | 초~중 | 읽음 | 7칸 프롬프트 뼈대와 긴 자료 지시 배치. 2차 요약글이다. |

---

## 5. 한계

### 5-1. 읽지 못한 출처 (7곳)

- **R28 vibeworkers/geo-rewrite, R29 uxjoseph/quote-video-prompt**: 브라우저 안전 검사에 막혔습니다. 나중에 직접 확인이 필요합니다.
- **S07 Google Workspace 프롬프팅 가이드 PDF**: 404였습니다. 작동하는 사본이 있으면 다시 분석할 수 있습니다.
- **S11 Reddit r/PromptEngineering**: 도구가 접근을 거부했습니다.
- **S14 Mastra**: 404였습니다.
- **S15 GeekNews**: 지정된 주소가 다른 글이었습니다. Anthropic 튜토리얼 원본은 S05로 대신 분석했습니다.
- **S16 스파르타클럽**: 404였습니다.

### 5-2. 일부만 읽은 출처

- **영상**
  - V09와 V13은 화면 캡처가 되지 않아 자막만 읽었습니다.
  - V14는 앞 17분 정도만 자세히 읽고 나머지는 챕터와 댓글 요약에 의존했습니다.
  - V19는 약 45분, V20은 1:04:37까지 읽었습니다.
- **S03 Anthropic 문서**: Opus 5와 Haiku 5.5 모델별 페이지는 차단됐습니다.
- **저장소**: 13곳은 README와 대표 파일 몇 개만 읽었습니다. 4-3 표의 "일부" 표시를 참고하세요.
- **wshobson/agents**: 별 수와 마지막 커밋일을 확인하지 못했습니다.
- **taste-skill과 impeccable**: 이번 조사 데이터가 없어 둘을 비교하지 못했습니다.

### 5-3. 검증하지 않은 주장

- **영상 속 수치와 연구 인용**: V02의 앵커링·아첨 연구, V07의 코넬 논문은 자동 자막 기준이며 원 논문을 확인하지 않았습니다.
- **효과를 주장하는 수치**: V01의 "146%", V04의 "4배 빠르다", R06의 블라인드 테스트, R19의 평가 결과, S17의 성능 향상 수치는 모두 자체 보고이거나 근거가 약합니다.
- **모델 이름과 설정값**: R05와 S03, S04에 나오는 모델 이름과 설정값은 빨리 바뀝니다. 레슨에 넣는다면 확인일을 함께 적어야 합니다.
- **discernment-nudge**: 노트에 적힌 동작이 실제와 같은지 설치해서 확인하지 않았습니다.
- **역할 부여, 구조화, 금지문의 효과**: 출처끼리 의견이 갈립니다(2-4 참고). 이 보고서의 결론은 다수 출처와 최신 공식 문서를 따른 판단입니다. 우리 콘텐츠에서 직접 A/B 비교를 해 본 결과는 아닙니다.

### 5-4. 라이선스 주의

- **모든 템플릿 문구는 직접 새로 써야 합니다.** MIT·Apache 출처라도 번역하거나 다듬어 옮기지 말고 구조만 빌려 씁니다. 출처는 지금처럼 MDX 하단 `{/* 출처 */}` 주석에 남깁니다.
- **문장을 가져오면 안 되는 출처**: 아래는 아이디어만 참고합니다.
  - 모든 YouTube 영상
  - Anthropic·OpenAI·Google·IBM 문서
  - Anthropic 튜토리얼(S05, 라이선스 파일 없음)
  - prompt-optimizer(R04, AGPL)
  - NirDiamant(R10, 비상업 전용)
  - 티스토리 두 곳(S18, S19, CC BY-NC-ND)
  - 라이선스가 없는 R27, R30
- **링크만 거는 출처**:
  - awesome-claude-code(R16, CC BY-NC-ND)
  - 유출 시스템 프롬프트 모음(R21, R22): 내용은 각 회사 소유라 저장소 라이선스가 권리를 보장하지 않습니다. R21은 광고가 많아 링크하지 않기를 권합니다.
  - Piebald(R24): 저장소는 MIT지만 본문은 Anthropic 제품 텍스트입니다.
- **조건이 붙는 출처**:
  - 12-factor-agents(R25, CC BY-SA): 글을 번안하면 같은 라이선스로 공개해야 하므로 아이디어만 쓰는 편이 안전합니다.
  - grill-me(R13): Matt Pocock의 작업에서 나온 것이라 쓴다면 이름을 함께 적어야 합니다.
  - awesome-nano-banana(R08): CC BY 4.0이지만 개별 프롬프트의 권리가 불명확하고 초상권 문제가 있습니다.
- **스킬 카탈로그 추가 전 확인할 것**:
  - anthropics/skills: 루트 LICENSE가 없으므로 `doc-coauthoring`, `discernment-nudge`, `skill-creator` 폴더의 LICENSE.txt를 직접 열어 봐야 합니다.
  - Composio 저장소: 라이선스 상태를 다시 확인해야 합니다.
