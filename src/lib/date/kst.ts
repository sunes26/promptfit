/**
 * 한국 시간(KST, UTC+9) 날짜 표시. 서버·브라우저 어디서나 같은 값이 나오게 Intl 대신 고정 오프셋으로 계산한다.
 */

const KST_OFFSET_MS = 9 * 60 * 60 * 1000;

/** 한국 날짜 "YYYY-MM-DD". 중복 방지 키·비교용. */
export function kstIsoDate(date: Date): string {
  return new Date(date.getTime() + KST_OFFSET_MS).toISOString().slice(0, 10);
}

/** 한국 날짜 "YYYY.MM.DD". 화면·메일에 보여 줄 때 쓴다. */
export function formatKstDate(date: Date): string {
  return kstIsoDate(date).replaceAll("-", ".");
}
