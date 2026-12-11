import { SOURCE_TYPES, type VaultItem, type VaultSourceType } from "../types";

/** select에 쓰는 열. user_id는 돌려주지 않는다. */
export const ROW_COLUMNS =
  "id, title, body, original_body, source_type, source_ref, source_href, blank_values, memo, created_at, updated_at";

function str(value: unknown): string | null {
  return typeof value === "string" ? value : null;
}

function isSourceType(value: unknown): value is VaultSourceType {
  return typeof value === "string" && (SOURCE_TYPES as readonly string[]).includes(value);
}

function toBlankValues(value: unknown): Record<string, string> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return {};
  return Object.fromEntries(Object.entries(value).filter((e): e is [string, string] => typeof e[1] === "string"));
}

/** 표 한 줄 → 화면 항목(snake → camel). 모양이 틀린 줄은 null. */
export function rowToItem(row: unknown): VaultItem | null {
  if (typeof row !== "object" || row === null) return null;
  const r = row as Record<string, unknown>;
  const id = str(r.id);
  const title = str(r.title);
  const body = str(r.body);
  const createdAt = str(r.created_at);
  const updatedAt = str(r.updated_at);
  if (id === null || title === null || body === null || createdAt === null || updatedAt === null) return null;
  if (!isSourceType(r.source_type)) return null;
  return {
    id,
    title,
    body,
    originalBody: str(r.original_body),
    sourceType: r.source_type,
    sourceRef: str(r.source_ref),
    sourceHref: str(r.source_href),
    blankValues: toBlankValues(r.blank_values),
    memo: str(r.memo) ?? "",
    createdAt,
    updatedAt,
  };
}
