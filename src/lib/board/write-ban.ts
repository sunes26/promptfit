/** 글쓰기 제한 상태(my_write_ban_status RPC 결과). 순수 함수만 둔다. */
export interface WriteBan {
  readonly permanent: boolean;
  /** 기간 제한일 때의 종료 시각(ISO). 영구면 null. */
  readonly until: string | null;
}

export function parseWriteBan(data: unknown): WriteBan | null {
  if (typeof data !== "object" || data === null) return null;
  const d = data as Record<string, unknown>;
  if (d.permanent === true) return { permanent: true, until: null };
  return typeof d.until === "string" && !Number.isNaN(Date.parse(d.until)) ? { permanent: false, until: d.until } : null;
}

const KST_OFFSET_MS = 9 * 60 * 60_000;
const pad = (n: number) => String(n).padStart(2, "0");

/** "12월 17일 14:00" (한국 시간) */
export function banEndLabel(until: string): string {
  const d = new Date(Date.parse(until) + KST_OFFSET_MS);
  return `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일 ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
}
