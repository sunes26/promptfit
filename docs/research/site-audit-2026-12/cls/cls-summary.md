# first-chat CLS 수정 검증 (audit-cls, base=수정 전 / after=LessonNotices 적용 후)
조건: Chrome 158, LH 12.8.2 모바일 3회 중앙값(시뮬레이션 Slow4G, CPU x4) + 데스크톱 1회, Playwright 412x823 DPR1.75 스로틀 없음. 진도 키 `promptfit:progress:v1`. 시나리오 A=새 방문자, B=안전카드(beginner-12,13) 완료, C=beginner-11·12·13 완료.
배너 조건: 안전 카드 게이트는 order>4 강의에서만(first-chat은 order 2라 해당 없음, 앞 강 안내만 뜸). 테스트 강의: first-chat(앞강 안내), first-chat/all, be-specific(order 6: 게이트+앞강 두 배너), choose-tool-signup(1강: 배너 없음), 대조군 /courses/beginner.
| 라우트 | LH 점수 base→after | LH CLS | LCP s | 데스크톱 CLS | Playwright CLS A / B / C (base→after) |
|---|---|---|---|---|---|
| first-chat | 85→92 | 0.140→0 | 3.61→3.31 | 0.033→0 | A 0.140→0 / B 0.140→0 / C 0→0 |
| first-chat/all | 84→90 | 0.147→0 | 3.60→3.60 | 0.032→0 | 0.147→0 / 0.147→0 / 0→0 |
| be-specific | 75→91 | 0.318→0 | 3.46→3.45 | 0.081→0 | A 0.318→0 / B 0.140→0 / C 0.140→0 |
| choose-tool-signup(배너 없음) | 90→90 | 0→0 | 3.61→3.60 | 0→0 | 0→0 (전 시나리오) |
| /courses/beginner(대조) | 95→92 | 0→0 | 3.00→3.30 | 0→0 | 0→0 / 0.0001 |

## 관찰 (after)
- 완료 방문자(C)·배너 없는 강의: `[data-lesson-notices]` 컨테이너는 fixed, 높이 0, 자식 0, 배경·패딩·그림자 없음. article 안 첫 자식 div 높이 0(마진 0)이라 헤더 y=146으로 서버 HTML과 같은 자리. 빈 공백·잔여 요소 없음.
- 헤더 위치는 모든 시나리오에서 146px 고정(수정 전은 배너가 끼면 301/516px로 밀림).
- 모바일 배너 위치: 하단 막대(65px, top=758) 바로 위에 뜸. first-chat: 앞 강 안내 131px(y 615~746). be-specific 새 방문자: 안전 카드 165 + 앞 강 131 + 간격 = 304px(y 442~746) = 첫 화면의 약 37%를 가리고 본문 일부(저장 버튼 아래 문단)를 덮음. 하단 막대는 가려지지 않고 "다음" 버튼은 보임. /all 페이지는 하단 막대가 없어 배너가 바닥에서 12px 위.
- 주의: 두 배너가 함께 뜨는 강의에서 화면 가림이 큼(전용 닫기는 안전 카드 배너에만 있음).
- 점수 차이: /courses/beginner 95→92, LCP 3.00→3.30은 코드 변경과 무관한 대조군이라 노이즈로 봄(개별 95/95/95 → 92/92/95).
- "하이드레이션 직후" 스크린샷은 `load` 이벤트 직후(스로틀 없음이라 하이드레이션 완료 전후 경계는 보장 못 함)를 `.2-load.png`로 저장.

## 스크린샷 (모두 audit-results\cls\<base|after>\shots\ 아래)
`<라우트>.1-nojs.png`(JS 끔, 서버 HTML) / `<라우트>.<A|B|C>.2-load.png` / `.3-stable.png` / (after만) `.4-scrolled-end.png`
라우트 키: first-chat, first-chat-all, be-specific, choose-tool-signup, courses-beginner.
대표: after\shots\be-specific.A.3-stable.png (두 배너+하단 막대), after\shots\first-chat.A.3-stable.png, base\shots\be-specific.A.3-stable.png (수정 전 밀림).
원본 JSON: base|after\clsshots.json, lh\*.json, lh-summary.json, lh-tables.md. 스크립트: scratchpad\measure-cls\ (clsshots.mjs, lh.mjs, summarize.mjs).
