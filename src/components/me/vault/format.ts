import { detectBlanks } from "@/lib/vault/blanks";
import { SOURCE_FROM, type VaultItem } from "@/lib/vault/types";

const KST_OFFSET_MS = 9 * 60 * 60 * 1000;
/** 저장과 수정 시각이 이 안이면 수정하지 않은 것으로 본다(같은 요청 안의 시각 차이). */
const UNEDITED_WINDOW_MS = 1000;

interface KstParts {
  day: string;
  md: string;
  time: string;
}

function kstParts(time: number): KstParts | null {
  if (Number.isNaN(time)) return null;
  const d = new Date(time + KST_OFFSET_MS);
  const pad = (n: number): string => String(n).padStart(2, "0");
  const md = `${pad(d.getUTCMonth() + 1)}.${pad(d.getUTCDate())}`;
  return {
    day: `${d.getUTCFullYear()}.${md}`,
    md,
    time: `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`,
  };
}

/** ISO 시각을 한국 시간 기준 "12.09"로. */
export function monthDay(iso: string): string {
  return kstParts(Date.parse(iso))?.md ?? "";
}

function isEdited(item: VaultItem): boolean {
  return Date.parse(item.updatedAt) - Date.parse(item.createdAt) > UNEDITED_WINDOW_MS;
}

/** "수정한 시각" 글자. 오늘이면 "오늘 09:40 수정", 아니면 "12.09 수정". 수정 전에는 "저장". */
export function modifiedLabel(item: VaultItem, now: Date): string {
  const at = kstParts(Date.parse(item.updatedAt));
  if (!at) return "";
  const verb = isEdited(item) ? "수정" : "저장";
  const today = kstParts(now.getTime())?.day === at.day;
  return today ? `오늘 ${at.time} ${verb}` : `${at.md} ${verb}`;
}

export function blankCountLabel(body: string): string {
  const count = detectBlanks(body).length;
  return count === 0 ? "빈칸 없음" : `빈칸 ${count}개`;
}

/** 카드 아래 한 줄: "템플릿에서 · 빈칸 2개 · 12.09 수정". */
export function cardMeta(item: VaultItem, now: Date): string {
  return [SOURCE_FROM[item.sourceType], blankCountLabel(item.body), modifiedLabel(item, now)]
    .filter((part) => part !== "")
    .join(" · ");
}

/** 상세 머리 한 줄 앞부분: "12.09 저장 · 오늘 09:40 수정". */
export function detailMeta(item: VaultItem, now: Date): string {
  const saved = `${monthDay(item.createdAt)} 저장`;
  return isEdited(item) ? `${saved} · ${modifiedLabel(item, now)}` : saved;
}

const HANGUL_START = 0xac00;
const HANGUL_END = 0xd7a3;

/** 마지막 글자에 받침이 있으면 "이", 없으면 "가". 한글이 아니면 "이"로 둔다. */
export function subjectParticle(word: string): "이" | "가" {
  const code = Array.from(word.trim()).at(-1)?.codePointAt(0) ?? 0;
  if (code < HANGUL_START || code > HANGUL_END) return "이";
  return (code - HANGUL_START) % 28 === 0 ? "가" : "이";
}

const WARNING_LABELS = 3;

/** 비어 있는 빈칸 안내: "빈칸 1개가 비어 있어요. 이대로 복사하면 [라벨]이 글자 그대로 들어가요." */
export function emptyBlankWarning(labels: readonly string[]): string {
  const shown = labels.slice(0, WARNING_LABELS);
  const rest = labels.length - shown.length;
  const list = shown.map((l) => `[${l}]`).join(", ");
  const tail = rest > 0 ? ` 외 ${rest}개` : "";
  // "외 N개" 뒤에는 늘 "가", 라벨 바로 뒤에는 마지막 라벨의 받침에 맞춘다.
  const particle = rest > 0 ? "가" : subjectParticle(shown.at(-1) ?? "");
  return `빈칸 ${labels.length}개가 비어 있어요. 이대로 복사하면 ${list}${tail}${particle} 글자 그대로 들어가요.`;
}
