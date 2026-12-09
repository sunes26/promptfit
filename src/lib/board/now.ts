const KST_OFFSET_MS = 9 * 60 * 60 * 1000;
const MINUTE_LENGTH = "YYYY-MM-DDTHH:mm".length;

/**
 * 지금 시각을 KST 'YYYY-MM-DDTHH:mm' 문자열로 돌려준다(분 단위).
 * 시간 표시 함수는 이 값을 `now` 인자로 받으므로, 서버 컴포넌트가 요청 시점(`await io()` 뒤)에
 * 한 번 만들어 props로 내려보낸다. 클라이언트 컴포넌트는 직접 부르지 않는다(hydration 불일치 방지).
 */
export function currentBoardNow(nowMs: number = Date.now()): string {
  return new Date(nowMs + KST_OFFSET_MS).toISOString().slice(0, MINUTE_LENGTH);
}
