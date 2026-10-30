import { Nanum_Pen_Script } from "next/font/google";

/**
 * 글꼴
 * - 본문·제목: Pretendard Variable (src/app/layout.tsx에서 npm 패키지 CSS로 불러온다)
 *   IBM Plex Sans KR(웹폰트)은 힌팅이 없어 Windows 100% 배율에서 작은 글씨가 번져 보여 바꿨다.
 * - 빨간펜 짧은 메모: Nanum Pen Script (Figma의 "Nanum Pen")
 */
export const nanumPen = Nanum_Pen_Script({
  weight: "400",
  subsets: ["latin"],
  display: "swap",
  preload: false,
  variable: "--font-nanum-pen",
});
