const KST_OFFSET_MS = 9 * 60 * 60 * 1000;

/** ISO 시각을 한국 시간 기준 "2026.10.21" 로. 서버·브라우저 설정과 무관하게 같은 결과. */
export function formatDate(iso: string): string {
  const time = Date.parse(iso);
  if (Number.isNaN(time)) return "";
  const d = new Date(time + KST_OFFSET_MS);
  const mm = String(d.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(d.getUTCDate()).padStart(2, "0");
  return `${d.getUTCFullYear()}.${mm}.${dd}`;
}
