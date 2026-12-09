import { EMPTY_WRITE_VALUES, type WriteFormValues } from "@/lib/board/write-schema";

export const DRAFT_STORAGE_KEY = "promptfit:board-write-draft:v1";

export type DraftSaveResult = "saved" | "empty" | "unavailable";

function getStorage(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    // 개인정보 보호 모드 등에서는 접근 자체가 예외를 던진다.
    return null;
  }
}

function asString(value: unknown): string {
  return typeof value === "string" ? value : "";
}

export function isEmptyDraft(values: WriteFormValues): boolean {
  return !values.title.trim() && !values.body.trim();
}

/** 이 브라우저(localStorage)에만 초안을 남긴다. 서버로는 보내지 않는다. */
export function saveDraft(values: WriteFormValues): DraftSaveResult {
  if (isEmptyDraft(values)) return "empty";
  const storage = getStorage();
  if (!storage) return "unavailable";
  try {
    storage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(values));
    return "saved";
  } catch {
    return "unavailable";
  }
}

export function loadDraft(): WriteFormValues | null {
  const storage = getStorage();
  if (!storage) return null;
  try {
    const raw = storage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null) return null;
    const record = parsed as Record<string, unknown>;
    const values: WriteFormValues = {
      ...EMPTY_WRITE_VALUES,
      category: asString(record.category),
      title: asString(record.title),
      body: asString(record.body),
    };
    return isEmptyDraft(values) ? null : values;
  } catch {
    return null;
  }
}

export function clearDraft(): void {
  try {
    getStorage()?.removeItem(DRAFT_STORAGE_KEY);
  } catch {
    // 지우지 못해도 화면 동작에는 영향이 없다.
  }
}
