/**
 * 4안 일러스트·사진 에셋 맵 (public/images, webp).
 * 원본: Figma XrkOfIa3dDfgNzYVEw9MOt 페이지 1의 "Generated Image" 프레임.
 * AI 생성 이미지예요. 공개 전에 라이선스·표기 조건을 확인해야 해요 (docs/redesign-assets.md).
 */
export interface SiteImage {
  readonly src: string;
  readonly width: number;
  readonly height: number;
}

function img(name: string, width: number, height: number): SiteImage {
  return { src: `/images/${name}.webp`, width, height };
}

export const IMAGES = {
  guideCharacter: img("guide-character", 960, 960), // 22:2 히어로 안내 캐릭터
  bannerStairs: img("banner-stairs", 1600, 686), // 22:3 계단 배너
  chatBubbles: img("chat-bubbles", 960, 960), // 22:4 말풍선
  checklist: img("checklist", 960, 960), // 22:5 클립보드
  photoOfficeHeadset: img("photo-office-headset", 1536, 1024), // 22:6
  photoOfficeLaptop: img("photo-office-laptop", 1536, 1024), // 22:7
  photoTeamMeeting: img("photo-team-meeting", 1536, 1024), // 22:8
  iconStripB: img("icon-strip-b", 960, 320), // 22:9
  bannerTeam: img("banner-team", 1600, 686), // 22:10
  mascotRobot: img("mascot-robot", 960, 960), // 22:11
  mascotPencil: img("mascot-pencil", 960, 720), // 22:12
  mascotTelescope: img("mascot-telescope", 960, 720), // 22:13
  mascotReader: img("mascot-reader", 960, 720), // 22:14
  iconStripA: img("icon-strip-a", 960, 320), // 22:15
  trophy: img("trophy", 960, 960), // 29:2
  questionBubble: img("question-bubble", 960, 960), // 29:3
} as const satisfies Record<string, SiteImage>;

export type ImageKey = keyof typeof IMAGES;
