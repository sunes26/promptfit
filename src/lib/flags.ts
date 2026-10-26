/**
 * 기능 스위치. 값은 `NEXT_PUBLIC_FLAG_<이름>=1`일 때만 켜진다(기본은 모두 꺼짐).
 * Next가 빌드 때 `process.env.NEXT_PUBLIC_*`를 문자열로 치환하므로
 * 환경 변수 이름은 아래처럼 하나씩 그대로 적어야 한다(동적 키 접근 금지).
 * 서버와 클라이언트 어디서든 같은 값을 돌려준다.
 */
export type Flag = "KAKAO_LOGIN" | "COMMUNITY" | "ADS" | "VIDEO";

export function isEnabled(flag: Flag): boolean {
  switch (flag) {
    case "KAKAO_LOGIN":
      return process.env.NEXT_PUBLIC_FLAG_KAKAO_LOGIN === "1";
    case "COMMUNITY":
      return process.env.NEXT_PUBLIC_FLAG_COMMUNITY === "1";
    case "ADS":
      return process.env.NEXT_PUBLIC_FLAG_ADS === "1";
    case "VIDEO":
      return process.env.NEXT_PUBLIC_FLAG_VIDEO === "1";
    default:
      return false;
  }
}
