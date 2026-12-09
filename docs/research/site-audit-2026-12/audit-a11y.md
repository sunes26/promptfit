# 접근성 정적 점검 (WCAG 2.2 AA) — 프롬핏

점검 방식: 소스 정적 읽기와 토큰 대비비 계산(임시 스크립트는 저장소 밖에서 실행). 렌더링·스크린리더 실측은 하지 않았다. 확신이 낮은 항목은 '추정'으로 표시했다. 저장소는 수정하지 않았다.
심각도: 높음(사용 차단·AA 명확한 위반) / 중간(AA 위반이거나 상당한 불편) / 낮음(개선 권장·AAA 또는 모범 사례).

## 1. 발견 사항

| ID | 심각도 | WCAG 기준 | 위치(파일:줄) | 근거 | 권장 조치 | 안전 수정 가능 여부 |
|---|---|---|---|---|---|---|
| A11-01 | 중간 | 1.4.3 대비(텍스트) | src/app/globals.css:34 `--color-text-placeholder:#8a93a6`. 사용처: src/components/ui/Field.tsx:70(CONTROL_BASE), ui/SearchField.tsx:47, ui/Select.tsx:103(선택 전 안내 글자), news/list/SubscribeForm.tsx:21, learn/CourseRequestBand.tsx:~100, app/prompts/page.tsx:52, catalog/CatalogBrowser.tsx:147 | 흰 바탕 3.09:1, bg-search(#f2f5fa) 2.82:1로 4.5:1 미달. placeholder 글자도 1.4.3 대상이다. Select의 placeholder는 입력칸이 아니라 실제 보이는 값 글자(span)다. | 토큰을 #656e82(tertiary와 같은 값, 흰 5.11 / search 4.68)로 올리거나 최소 #6b7488(흰 4.69). #6b7488은 bg-search에서 4.29라 부족하다. 값이 text-primary(16:1)와 구분되므로 안내 글자임은 유지된다. | 가능 (토큰 1줄) |
| A11-02 | 중간 | 1.4.11 비텍스트 대비 | src/components/ui/Checkbox.tsx:35 (상자 `border-border-strong` #d5dbe8), learn/QuizOption.tsx:~40 (미선택 라디오 원 `border-border-strong`), QuizOption.tsx:~58 (OPTION_STATE.default 테두리) | 체크박스·라디오의 미선택 경계가 흰 바탕 1.39:1이다. 상태를 알려 주는 컨트롤의 경계라 3:1이 필요하다. 입력칸은 이미 border-input(4.02:1)으로 맞춰 둔 것과 불일치한다. 옵션 버튼 전체 테두리는 글자가 있어 면제되지만, 라디오 원과 체크 상자는 해당된다. | Checkbox 상자와 QuizOption 원의 미선택 테두리를 `border-border-input`(#767f93)로 교체. | 가능 (클래스 교체) |
| A11-03 | 중간 | 2.1.4 문자 키 단축키 | src/components/layout/SearchShortcut.tsx:~40 (`/` 키) | 수정키 없는 `/` 한 글자로 검색이 열린다. 입력칸 밖 어디서나 동작하고 끄거나 바꿀 수단이 없다. 음성 입력 사용자의 오작동 위험이 있다. 레벨 A 기준이다. | `/` 단축키를 없애고 Ctrl/⌘+K만 두거나, 끄기 설정을 제공한다. | 가능하나 동작이 바뀐다. 제품 판단 필요 |
| A11-04 | 중간 | 2.2.2 일시정지·중지·숨기기 | src/components/content/ZoomImage.tsx:76-85 (`LOOPS=3`), zoom-regions.ts:56 (durationMs) | 화면에 5초 넘게 자동으로 확대·이동하는 애니메이션이 3번 반복된다. 일시정지 버튼은 없고 '확대 다시 보기'만 있다. prefers-reduced-motion은 마운트 때 한 번만 읽는다(설정이 바뀌면 반영 안 됨, 추정). 총 길이는 regions 수에 따라 다르므로 실측이 필요하다. | 5초를 넘으면 '일시정지/정지' 버튼 추가, 또는 사용자가 누를 때만 재생(자동 재생 제거). matchMedia change 이벤트 구독. | 가능 (컴포넌트 단독) |
| A11-05 | 중간 | 3.3.1 오류 식별 / 4.1.3 상태 메시지 | src/components/auth/SignupForm.tsx:~138 (약관 오류 `<p>`) | 약관 동의 오류가 체크박스에 aria-describedby/aria-invalid로 연결되지 않고 role=alert도 없다. 제출 후 스크린리더 사용자는 오류 발생을 알기 어렵다. 이메일·비밀번호 칸은 Field가 연결해 준다. | 오류 `<p>`에 id를 달고 Checkbox에 aria-describedby·aria-invalid 전달. 제출 실패 시 첫 오류로 초점 이동 또는 요약 role=alert. | 가능 |
| A11-06 | 중간 | 3.3.1 / 1.3.1 | src/components/auth/LoginForm.tsx:55-57 | 로그인 오류는 폼 하단 공용 `role=alert` 문단 하나뿐이고, 어느 칸이 문제인지 입력칸에 aria-invalid/aria-describedby가 없다. 알림 자체는 항상 DOM에 있어 낭독은 된다(양호). 오류 문구가 "이메일과 비밀번호를 모두 입력해 주세요"처럼 칸을 짚지 않는다. | 칸별 error prop을 쓰거나 최소한 오류 시 첫 문제 칸에 초점을 옮긴다. | 가능 |
| A11-07 | 중간 | 2.5.3 이름에 레이블 포함 | src/components/content/TermButton.tsx:57 | aria-label이 `${plain}, ${term} 뜻 보기`로 보이는 글자(children)를 덮어쓴다. `<Term id="x">다른 글</Term>`처럼 children이 plain과 다르면 보이는 글자가 접근 가능한 이름에 없다. children 생략(=plain) 때는 통과한다. 본문 사용례는 전수 확인하지 않았다(추정). | aria-label 대신 sr-only 보조 글자(`<span class="sr-only"> — 뜻 보기</span>`)를 children 뒤에 붙인다. | 가능 |
| A11-08 | 낮음 | 2.1.1 / 4.1.2 | src/mdx-components.tsx:84-89 (`pre` overflow-x-auto) | 가로로 스크롤되는 코드 블록에 tabindex가 없다. Chrome·Firefox는 스크롤 영역을 자동으로 초점 가능하게 하지만 Safari 일부 버전은 아니다(추정). 표는 이미 `tabIndex=0 role=region`로 처리해 두었다. | `pre`에 `tabIndex={0}` + aria-label(예: "코드, 가로 스크롤") 추가. | 가능 |
| A11-09 | 낮음 | 1.3.1 / 4.1.2 | src/mdx-components.tsx:90-99 (table 래퍼) | 모든 표 래퍼가 `aria-label="표"`로 같은 이름이고, 스크롤이 없어도 항상 탭 정지점이 된다. th에 scope 속성이 없고 caption이 없다(thead의 th는 암묵적 열 머리글이라 단순 표는 통과). 행 머리글이 있는 표는 보조기기가 알 수 없다(추정). | 래퍼 label을 표 앞 제목으로 연결하거나 `caption` 지원, 필요한 표에 `scope="row"` 허용. | 가능 (MDX 원고 영향 확인 필요) |
| A11-10 | 낮음 | 4.1.2 | src/components/news/week/WeekControls.tsx:26 | `<span aria-label="3개">`는 role 없는 span의 aria-label이라 무시된다(ARIA 오용). 숫자 "3"만 읽힌다. | sr-only로 "개"를 붙이거나 `role="img"` 지정, 또는 라벨 삭제. | 가능 |
| A11-11 | 낮음 | 2.4.3 포커스 순서 | src/components/layout/UserMenu.tsx:21-23 | Esc로 닫을 때 메뉴 안(링크)에 초점이 있었다면 hidden이 되며 초점이 body로 사라진다. MobileMenu는 버튼으로 복귀시키는데 UserMenu는 그렇지 않다. 바깥 클릭·Tab 이탈 닫힘은 양호(포인터만 처리, Tab 이탈 시 열린 채 남음). | Esc 시 트리거 버튼으로 focus() 복귀. | 가능 |
| A11-12 | 낮음 | 2.1.1 / 모범 사례 | src/components/ui/Overlay.tsx:155-161 와 ui/Select.tsx / useSelectState.ts:119 | Overlay의 Esc 핸들러는 `event.defaultPrevented`를 보지 않고 stopPropagation만 한다(같은 document 리스너라 효과 없음). Modal 안의 Select에서 Esc를 누르면 목록만 닫혀야 하는데 모달까지 같이 닫힌다(추정, 실측 필요). | Overlay onKeyDown에서 `if (event.defaultPrevented) return;` 추가. | 가능 |
| A11-13 | 낮음 | 4.1.2 / 모범 사례 | src/components/auth/PasswordInput.tsx:18-19 | 토글 버튼이 aria-pressed와 상태에 따라 바뀌는 aria-label을 동시에 쓴다("숨기기"+눌림 → 이중 의미). 위치가 `top-[30px]` 고정이라 레이블이 두 줄로 접히거나 힌트/글자 확대 시 어긋날 수 있다(추정). news/week/BookmarkButton.tsx:16도 같은 패턴. | 레이블은 고정("비밀번호 표시")하고 aria-pressed로 상태 전달. 버튼 위치는 입력칸 래퍼 기준으로. | 가능 |
| A11-14 | 낮음 | 1.3.1 | src/components/auth/OAuthButtons.tsx:~117 (OrEmail) | `role="separator"` 안에 글자("또는 이메일")를 넣었고 aria-label이 같다. separator는 자식이 표현용이라 글자가 이중이거나 무시된다(스크린리더별 차이, 추정). | 장식 구분선은 aria-hidden, 글자는 일반 span. | 가능 |
| A11-15 | 낮음 | 4.1.3 상태 메시지 | src/components/home/PromptLibrary.tsx:82-96 | 분류 칩을 바꿔 목록이 바뀌어도 결과 안내가 없다(aria-live 없음). 칩은 aria-pressed 그룹으로 양호하다. | sr-only `role=status`에 "분류: X, N개" 안내. | 가능 |
| A11-16 | 낮음 | 1.4.3 (추정) / 1.4.12 | src/components/news/media/ImageMedia.tsx:22, MediaFrame.tsx:46,59, VideoMedia.tsx:19 | 10~11px(text-[0.625rem]/[0.6875rem]) 흰 글자가 사진 위 `bg-black/55`에 놓인다. 원문 사진 밝기에 따라 대비가 달라진다(추정). 크기가 12px 미만이라 가독성도 낮다. MediaFrame은 role=img라 안의 글자는 보조기기에 안 읽히므로 aria-label(describeMedia)에 출처가 들어 있어 양호. | 출처 뱃지 배경을 bg-black/70 이상, 글자 12px 이상으로. | 가능 |
| A11-17 | 낮음 | 2.4.7 / 2.4.11 | src/components/news/NewsCard.tsx:47 (`focus-visible:outline-none`), 169 (`focus-within:border-accent shadow`) | 카드 링크의 outline을 제거하고 카드 전체의 테두리 색 변화(1px)와 그림자로 초점을 표시한다. 보이지만 약하다(border-strong #d5dbe8 → accent, 변화폭 큼 3:1 이상은 충족하나 두께 1px). 같은 패턴: learn/CompleteRecommend.tsx:69, news/list/SubscribeForm.tsx:21(ring accent/30 + border). | 카드 `focus-within:ring-2 ring-accent`로 2px 이상 보장. | 가능 |
| A11-18 | 낮음 | 3.2.5(AAA)/G201 모범 사례 | src/mdx-components.tsx:15, auth/SignupForm.tsx:~134, news/detail/NewsDetailHeader.tsx:34 | 외부 링크 `target=_blank`에 새 창 안내가 본문 링크(MdxLink)·약관 링크에는 없다. NewsDetailHeader는 aria-label로 안내해 양호. | MdxLink에 sr-only "(새 창)" 추가. | 가능 |
| A11-19 | 낮음 | 1.3.1 | src/components/learn/QuizPanel.tsx:277-281 | 문항마다 `<section aria-labelledby>`가 region 랜드마크가 되어 한 페이지에 랜드마크가 문항 수만큼 늘어난다(추정). | section → div role=group 또는 aria-labelledby 제거. | 가능 |
| A11-20 | 낮음 | 2.5.8 목표 크기 | src/components/layout/Footer.tsx:63 (데스크톱 링크 `md:min-h-0 md:py-[5px]` + `leading-none` 14px) | 데스크톱 푸터 링크 높이가 약 24px로 AA 최소선에 딱 맞는다(권장 44는 모바일만 충족). 줄간격 `leading-none`은 1.4.12 텍스트 간격 확대 시 글자 잘림 위험(추정). 그 외 버튼·링크는 min-h-11(44px) 이상이 일관되게 적용돼 양호(board 일부 32~36px는 AA 통과). | 푸터 링크 py를 키워 32px 이상으로. | 가능 |
| A11-21 | 낮음 | 1.3.1 (추정) | src/components/ui/Pagination.tsx / LessonTabs.tsx:111-121 | tabpanel에 `tabIndex=0`이 없다(패널 안에 초점 가능한 요소가 없을 때 APG 권고). ViewToggle/Chip은 aria-pressed로 양호. | 내용이 정적인 탭 패널에만 tabIndex=0. | 가능 |

## 2. 게시판세션 이관 (읽기만, 수정 금지 영역)

| ID | 심각도 | WCAG 기준 | 위치 | 근거 | 권장 조치 | 안전 수정 가능 여부 |
|---|---|---|---|---|---|---|
| A11-B1 | 중간 | 1.4.3 | src/components/board/list/BoardSide.tsx:28 | 순위 4위 이하 숫자가 `text-border-strong`(#d5dbe8) 흰 바탕 1.39:1, 글자 정보이므로 AA 위반. | `text-text-tertiary`로. | 게시판세션 이관 |
| A11-B2 | 낮음 | 1.4.3 | board/detail/PostHeader.tsx:21, BoardTableRow.tsx:35, BoardSide.tsx:87, BoardMobileList.tsx:68 | 12~13px `text-accent`(#2f6bf2). 흰 바탕은 4.66:1로 통과하나 bg-surface(4.31)·accent-weak(4.19) 위에 놓이면 미달. 배경 확인 필요(추정). 12px 이하 글자 21곳(board 전체). | 작은 글자는 `text-accent-strong`. | 게시판세션 이관 |
| A11-B3 | 낮음 | 2.1.1 모범 사례 | board/write/EditorToolbar.tsx:29 | `role="toolbar"`인데 화살표 이동(roving tabindex)이 없다. 모든 버튼이 탭 정지점이라 동작에는 문제 없지만 toolbar 패턴과 불일치. 비활성 '이미지' 버튼은 title 툴팁 의존. | role 제거(그룹으로) 또는 roving 구현. | 게시판세션 이관 |
| A11-B4 | 낮음 | 3.3.1 | board/write/BodyField.tsx:36-47 | 오류가 aria-describedby·aria-invalid로 연결된 점은 양호. 다만 Field가 이미 오류 `<p>`를 그리는지 확인 필요(중복 가능, 추정). textarea `focus:outline-none`은 래퍼 테두리 색 변화에 의존(확인 필요). | 점검 후 중복 제거. | 게시판세션 이관 |
| A11-B5 | 낮음 | 2.5.8 | board/detail/ReportButton.tsx:88,120,127 | 목표 크기 32~36px로 AA(24px) 통과, 권장 44px 미달. | min-h-11. | 게시판세션 이관 |

## 3. 양호 확인 항목 (점검 결과 문제 없음)

- src/app/layout.tsx: `lang="ko"`, SkipLink(포커스 시 표시)+`main#main tabIndex=-1`, header/nav/main/footer 랜드마크, viewport에 maximum-scale·user-scalable 제한 없음. 글자 크기는 rem 기반이라 확대에 대응한다.
- globals.css: 전역 `:focus-visible` 2px accent 아웃라인 정의, 어두운 면(`data-surface`)에서 흰색 전환, `prefers-reduced-motion`에서 애니메이션·전환 0.01ms 및 smooth scroll 해제. `scroll-padding-top/bottom`으로 고정 헤더·하단 막대에 가려지는 초점(2.4.11) 대응. tabindex>0 사용 없음. `outline-none` 사용처는 대체 표시(ring/border/has-focus-visible/peer-focus-visible)가 있어 문제 없음(약한 곳은 A11-17).
- Header/MobileMenu: aria-expanded·aria-controls·동적 aria-label, Esc로 닫고 버튼으로 초점 복귀, 항목 선택 시 닫힘. 아이콘 전부 aria-hidden. 모바일 메뉴는 모달이 아닌 펼침(disclosure)이라 초점 트랩 불필요.
- Modal/Drawer/BottomSheet(Overlay): role=dialog, aria-modal, aria-labelledby, 초점 트랩, Esc, 닫을 때 초점 복귀, 스크롤 잠금. 닫기 버튼 44px.
- Select: WAI-ARIA select-only combobox 패턴(role=combobox, aria-expanded, aria-controls, aria-activedescendant, listbox/option, aria-selected, Home/End/방향키/글자 입력 이동, Esc, 바깥 클릭·blur 닫힘). Field가 label·hint·error(aria-describedby/aria-invalid/aria-required)를 연결.
- Input/Textarea/Field: label 연결, 필수 표시 sr-only, 오류 아이콘+글자(색만 쓰지 않음), 오류색 error-strong 5.2:1.
- Toast: 상시 존재하는 `role=status aria-live=polite` 영역(처음부터 DOM에 있어 낭독됨). CopyButton: 같은 방식의 상시 sr-only 상태 영역, 복사 실패 문구 제공, 아이콘 aria-hidden.
- LessonTabs: tablist/tab/tabpanel, 로빙 tabindex, 방향키·Home·End. QuizOptionGroup: radiogroup, 방향키, 로빙 tabindex. 정답/오답은 색 외에 '정답/오답' 글자와 아이콘으로도 표시. 퀴즈·진단 결과는 role=status/aria-live, 오류는 role=alert, 결과 제목으로 초점 이동.
- 이미지: 본문 Figure는 alt 필수(MdxImage만 alt 누락 시 빈 alt로 대체, 낮음), 카드 이미지는 alt="" 장식 처리. 뉴스 미디어는 role=img+aria-label로 요약. NewsCard는 카드 전체 링크 방식인데 링크 이름에 제목을 포함해 "상세 보기" 중복 문제 없음. 북마크 버튼은 제목 포함 레이블.
- 링크 구분: 본문 `.link`는 밑줄, 인증 폼 링크도 밑줄. 용어 버튼은 점선 밑줄. 색만으로 구분하지 않음.
- 자동재생 미디어: video/audio/iframe/autoplay 없음(VideoMedia는 정적 모양만 그리는 장식으로 실제 재생 컨트롤 없음 — 눌러 볼 수 있는 모양이라 혼동 가능, 추정). 자동 넘김 캐러셀 없음(TemplateRail은 수동 넘김, reduced-motion 반영).
- 제목 구조: 각 페이지에 h1이 컴포넌트나 페이지에 존재(전수 렌더 확인은 안 함). 홈 섹션은 h2→h3 순서.
- 아이콘 전용 버튼: 검색(aria-label), 북마크, 이전/다음, 검색어 지우기 등 모두 aria-label이 있고 lucide 아이콘은 aria-hidden.

## 4. 색 토큰 대비 계산 (globals.css 토큰 → 상대휘도, 소수 둘째 자리)

기준: 일반 글자 4.5:1, 큰 글자·UI 3:1. `X` = 미달.

| 전경 \ 배경 | page #fff | surface #f4f6fa | surface-2 #e8ecf4 | mint #eaf6f5 | lavender #eeeafd | accent-weak #eef3ff | teal-weak #e1f5f2 | warning-weak #fff3ee | error-weak #fdecec | search #f2f5fa |
|---|---|---|---|---|---|---|---|---|---|---|
| text-primary #16203a | 16.13 | 14.91 | 13.62 | 14.59 | 13.69 | 14.52 | 14.25 | 14.83 | 14.12 | 14.76 |
| text-secondary #5b6478 | 5.93 | 5.48 | 5.01 | 5.37 | 5.04 | 5.34 | 5.24 | 5.46 | 5.20 | 5.43 |
| text-tertiary #656e82 | 5.11 | 4.73 | **4.32 X** | 4.63 | **4.34 X** | 4.60 | 4.52 | 4.70 | **4.48 X** | 4.68 |
| text-meta #444d61 | 8.47 | 7.83 | 7.15 | 7.66 | 7.19 | 7.62 | 7.48 | 7.79 | 7.41 | 7.75 |
| text-placeholder #8a93a6 | **3.09 X** | 2.85 X | 2.61 X | 2.79 X | 2.62 X | 2.78 X | 2.73 X | 2.84 X | 2.70 X | 2.82 X |
| text-disabled #9aa3b5 | 2.54 (비활성은 면제) | 2.34 | 2.14 | | | | | | | |
| accent #2f6bf2 | 4.66 | **4.31 X** | **3.94 X** | **4.22 X** | **3.96 X** | **4.19 X** | **4.12 X** | **4.28 X** | **4.08 X** | **4.26 X** |
| accent-strong #1f55d6 | 6.31 | 5.83 | 5.33 | 5.71 | 5.35 | 5.68 | 5.57 | 5.80 | 5.52 | 5.77 |
| teal #0e9f8e | **3.30 X(글자)** | | | | | | | | | |
| teal-strong #097668 | 5.52 | 5.10 | 4.66 | 5.00 | 4.69 | 4.97 | 4.88 | 5.08 | 4.83 | 5.05 |
| warning #ff6b3d | **2.83 X** | | | | | | | | | |
| warning-strong #b8461f | 5.34 | 4.93 | 4.51 | 4.83 | 4.53 | 4.80 | 4.71 | 4.91 | 4.67 | 4.88 |
| error #e5484d | **3.91 X(글자)** | | | | | | | | | |
| error-strong / pen-red #c9343a | 5.20 | 4.81 | 4.39 X | 4.71 | 4.42 X | 4.68 | 4.60 | 4.78 | 4.56 | 4.76 |
| success #0a7c6f | 5.09 | 4.70 | **4.30 X** | 4.61 | **4.32 X** | 4.58 | 4.50 | 4.68 | **4.46 X** | 4.66 |
| lavender-strong #5b4bc4 | 6.46 | 5.98 | 5.46 | 5.85 | 5.49 | 5.82 | 5.71 | 5.94 | 5.66 | 5.92 |

흰 글자 대비: accent 4.66 / accent-strong 6.31 / lavender-button 5.05 통과, teal #0e9f8e 3.30(큰 글자·아이콘만), error 3.91, warning 2.83은 글자용 불가. 잉크(#16203a) 바탕 위: text-disabled 6.36, text-placeholder 5.23, text-inverse/90 약 13:1 통과. 비텍스트: border-input 4.02(흰)로 통과, border-strong 1.39·border-default 1.18은 정보 전달 경계로는 미달(A11-02).

해석:
- 코드에서 실제로 미달 조합이 쓰이는지 확인된 것은 placeholder(흰·search 바탕, A11-01)뿐이다.
- accent(#2f6bf2) 글자는 흰 바탕만 통과한다. 회색·연한 색 면 위의 작은 `text-accent`(board 12~13px, catalog/CatalogFilters.tsx:34 '초기화' 등)는 배경 확인이 필요하다(추정).
- text-tertiary·success·error-strong는 surface-2(#e8ecf4)·lavender 면 위에서 4.3~4.4로 근소 미달이다. 해당 배경과 같은 요소에 쓴 사례는 grep으로 못 찾았다(런타임 중첩 가능성은 추정).
- 권장: 토큰 변경은 placeholder만 우선(A11-01). 나머지는 사용처 추가 때 "surface-2·lavender 위 text-tertiary 금지" 규칙을 문서화.

## 5. 한국어 줄간격·확대 대응
body line-height 1.75, text-body-lg 1.8, 제목 1.3~1.4, `word-break: keep-all` + `overflow-wrap:anywhere`로 글자 확대·좁은 폭 대응이 양호하다. 헤더는 폭(rem 컨테이너 쿼리)으로 접혀 글자 확대 시 메뉴가 밀리지 않는다. 약점은 `leading-none` 고정 줄간격(Footer·Button·CopyButton 등 한 줄 버튼, A11-20)과 10~11px 소글자(A11-16, MobileTabBar.tsx:50 `text-[0.6875rem]` 11px 탭 레이블)다. 1.4.12 사용자 지정 줄간격에서 글자 잘림 여부는 실측이 필요하다(추정).
