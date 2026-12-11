import { MAX_URL_LENGTH } from "@/components/content/prompt-links";

/*
 * 보관함 [○○에서 열기] 버튼 규칙(2026-12-11 실제 확인).
 * - ChatGPT: ?q=는 열자마자 보내 버려서 쓰지 않는다. ?prompt=는 입력칸에만 채운다(확인함).
 * - Claude: claude.ai/new?q=는 로그인 없이 확인할 수 없었다 → 복사한 뒤 새 대화를 연다.
 * - Gemini: 공식 미리 채우기가 없다 → 복사한 뒤 연다.
 * - 주소가 2,000자를 넘으면 모두 복사 후 열기.
 */

export type VaultTool = "chatgpt" | "claude" | "gemini";

export const VAULT_TOOLS: readonly VaultTool[] = ["chatgpt", "claude", "gemini"];

export interface VaultOpenTarget {
  url: string;
  /** true면 먼저 클립보드에 복사하고 "붙여 넣으세요" 안내를 띄운다 */
  copyFirst: boolean;
}

export function vaultOpenTarget(tool: VaultTool, text: string): VaultOpenTarget {
  if (tool === "claude") return { url: "https://claude.ai/new", copyFirst: true };
  if (tool === "gemini") return { url: "https://gemini.google.com/app", copyFirst: true };
  const url = `https://chatgpt.com/?prompt=${encodeURIComponent(text)}`;
  if (url.length > MAX_URL_LENGTH) return { url: "https://chatgpt.com/", copyFirst: true };
  return { url, copyFirst: false };
}
