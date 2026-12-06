# 4안 리디자인 이미지 에셋

모두 **AI 생성 이미지**예요. 공개 전에 생성 도구의 라이선스·상업적 이용·표기 조건을 확인해야 해요.

- 원본: Figma `XrkOfIa3dDfgNzYVEw9MOt` 페이지 1, "Generated Image" 프레임 (22:2~22:15, 29:2, 29:3)
- 위치: `public/images/*.webp` (일러스트 960px q84, 사진·배너 1600px q78)
- 코드에서 쓰는 이름: `src/lib/images.ts`

| 파일 | Figma 노드 | 내용 |
|---|---|---|
| guide-character | 22:2 | 안내 캐릭터(태블릿 든 여성, 3D) |
| banner-stairs | 22:3 | 파란 배경 계단 배너 |
| chat-bubbles | 22:4 | 말풍선 두 개 |
| checklist | 22:5 | 클립보드 체크리스트 |
| photo-office-headset / laptop / team-meeting | 22:6~22:8 | 사무실 사진 3종(실존 인물처럼 보이는 생성 사진) |
| icon-strip-b / icon-strip-a | 22:9 / 22:15 | 아이콘 모음 |
| mascot-robot / pencil / telescope / reader | 22:11~22:14 | 마스코트 |
| trophy | 29:2 | 트로피 |
| question-bubble | 29:3 | 물음표 말풍선 |

확인할 점: 사진 3종은 실존 인물처럼 보여 오해 소지가 없는지, 생성 도구 약관상 표기가 필요한지.

## Tool logos (`src/components/ui/ToolLogo.tsx`)

ChatGPT (OpenAI), Claude and Google Gemini marks come from Simple Icons 15.22.0 (CC0 for the SVG data). The trademarks belong to OpenAI, Anthropic and Google; they are used only to name the tool next to its guide link, as the footer notice says. Before launch, check each company's brand guidelines (colour, clear space, no modification). The Gemini gradient is our own approximation.
