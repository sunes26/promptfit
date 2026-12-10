import { currentBoardNow } from "./now";
import { BOARD_CATEGORIES, type BoardPostCategory } from "./categories";

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;

/** 'YYYY-MM-DDTHH:mm'을 [연, 월, 일, 시:분]으로 쪼갠다. */
function splitPostedAt(postedAt: string): { y: string; mo: string; d: string; hm: string } {
  const [date = "", time = ""] = postedAt.split("T");
  const [y = "", mo = "", d = ""] = date.split("-");
  return { y, mo, d, hm: time.slice(0, 5) };
}

function toMs(postedAt: string): number {
  return Date.parse(postedAt);
}

/**
 * 같은 날(now 기준) 글은 'HH:mm', 아니면 'MM.DD'. now보다 미래인 글은 항상 'MM.DD'.
 * now는 'YYYY-MM-DDTHH:mm'(KST). 생략하면 실제 현재 시각이므로 서버 컴포넌트는 now를 내려 준다.
 */
export function formatBoardDate(postedAt: string, now: string = currentBoardNow()): string {
  const { mo, d, hm } = splitPostedAt(postedAt);
  const sameDay = postedAt.slice(0, 10) === now.slice(0, 10) && postedAt <= now;
  return sameDay ? hm : `${mo}.${d}`;
}

/** 예: 2026.12.09 09:41 */
export function formatBoardDateTime(postedAt: string): string {
  const { y, mo, d, hm } = splitPostedAt(postedAt);
  return `${y}.${mo}.${d} ${hm}`;
}

/** 댓글 시각. 예: 12.09 09:58 */
export function formatBoardCommentTime(postedAt: string): string {
  const { mo, d, hm } = splitPostedAt(postedAt);
  return `${mo}.${d} ${hm}`;
}

/** 사이드 문구용 상대 시각. 하루 넘으면(또는 미래면) 'MM.DD'. */
export function formatBoardRelative(postedAt: string, now: string = currentBoardNow()): string {
  const diff = toMs(now) - toMs(postedAt);
  if (diff < 0 || diff >= DAY_MS) return formatBoardDate(postedAt, now);
  if (diff < MINUTE_MS) return "방금 전";
  if (diff < HOUR_MS) return `${Math.floor(diff / MINUTE_MS)}분 전`;
  return `${Math.round(diff / HOUR_MS)}시간 전`;
}

/** 천 단위 쉼표. 예: 1,204 */
export function formatCount(n: number): string {
  return n.toLocaleString("en-US");
}

export function getCategoryLabel(category: BoardPostCategory): string {
  if (category === "notice") return "공지";
  return BOARD_CATEGORIES.find((c) => c.id === category)?.label ?? category;
}

/** 프롬프트 블록 위 제목. 질문글만 다르다. */
export function getPromptLabel(category: string): string {
  return category === "question" ? "제가 보낸 프롬프트" : "프롬프트";
}
