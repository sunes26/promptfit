import { IBM_Plex_Sans_KR, Nanum_Pen_Script } from "next/font/google";

/**
 * Figma 텍스트 스타일과 같은 글꼴.
 * - 본문·제목: IBM Plex Sans KR (Regular 400 / SemiBold 600 / Bold 700)
 * - Figma의 Medium 500(라벨)은 SemiBold 600으로 그린다: 한글 글꼴 파일 수를 25% 줄여 첫 화면을 빠르게 하기 위해서.
 * - 빨간펜 짧은 메모: Nanum Pen Script (Figma의 "Nanum Pen")
 * 한글 글리프는 unicode-range 조각으로 자체 호스팅되고 필요할 때만 받는다(preload는 라틴만).
 */
export const plexKr = IBM_Plex_Sans_KR({
  weight: ["400", "600", "700"],
  subsets: ["latin"],
  display: "swap",
  // 한글은 unicode-range 조각이 수백 개라 미리 받으면(preload) 첫 화면이 크게 늦어진다.
  // 끄면 브라우저가 화면에 실제로 쓰인 글자 조각만 받는다.
  preload: false,
  variable: "--font-plex-kr",
});

export const nanumPen = Nanum_Pen_Script({
  weight: "400",
  subsets: ["latin"],
  display: "swap",
  preload: false,
  variable: "--font-nanum-pen",
});
