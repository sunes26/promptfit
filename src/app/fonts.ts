import { IBM_Plex_Sans_KR, Nanum_Pen_Script } from "next/font/google";

/**
 * Figma 텍스트 스타일과 같은 글꼴.
 * - 본문·제목: IBM Plex Sans KR (Regular 400 / Medium 500 / SemiBold 600 / Bold 700)
 * - 빨간펜 짧은 메모: Nanum Pen Script (Figma의 "Nanum Pen")
 * 한글 글리프는 unicode-range 조각으로 자체 호스팅되고 필요할 때만 받는다(preload는 라틴만).
 */
export const plexKr = IBM_Plex_Sans_KR({
  weight: ["400", "500", "600", "700"],
  subsets: ["latin"],
  display: "swap",
  variable: "--font-plex-kr",
});

export const nanumPen = Nanum_Pen_Script({
  weight: "400",
  subsets: ["latin"],
  display: "swap",
  preload: false,
  variable: "--font-nanum-pen",
});
