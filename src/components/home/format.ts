/** "2026-10-20" -> "10.20" */
export function shortDate(iso: string): string {
  return iso.slice(5).replace("-", ".");
}

/** "2026-10-20" -> "2026.10.20" */
export function longDate(iso: string): string {
  return iso.replaceAll("-", ".");
}
