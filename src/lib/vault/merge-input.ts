import { isSitePath } from "./site-path";
import { VAULT_LIMITS, type VaultCreateInput, type VaultItem } from "./types";

/*
 * 이 브라우저 항목을 계정으로 보내기 전에 서버 검사(schema.ts)를 통과하게 다듬는다.
 * 서버는 입력 하나만 틀려도 묶음 전체를 거절하므로, 보내기 전에 고치거나 빼 둔다.
 * 브라우저 저장소는 손글씨 검사기라 서버보다 느슨하다(제목 공백·빈 본문·긴 빈칸 이름 등).
 */

const UNTITLED = "제목 없음";

/** 제목이 비면 본문 첫 줄(120자), 그것도 없으면 "제목 없음". */
function titleOf(item: VaultItem): string {
  const own = item.title.trim().slice(0, VAULT_LIMITS.title);
  if (own !== "") return own;
  const firstLine = item.body.trim().split(/\r?\n/, 1)[0]?.trim() ?? "";
  return firstLine.slice(0, VAULT_LIMITS.title) || UNTITLED;
}

/** 서버 한도를 넘는 이름·값은 뺀다. */
function blankValuesOf(values: Readonly<Record<string, string>>): Record<string, string> {
  return Object.fromEntries(
    Object.entries(values).filter(([key, value]) => key.length <= VAULT_LIMITS.title && value.length <= VAULT_LIMITS.body),
  );
}

/** 보낼 수 있는 값으로 고친다. 본문이 공백뿐이면 보낼 수 없으므로 null(로컬에 남긴다). */
export function toMergeInput(item: VaultItem): VaultCreateInput | null {
  if (item.body.trim() === "") return null;
  const hasRef = item.sourceType !== "custom" && item.sourceRef !== null && item.sourceRef !== "";
  return {
    title: titleOf(item),
    body: item.body,
    originalBody: item.originalBody !== null && item.originalBody.trim() !== "" ? item.originalBody : null,
    sourceType: hasRef ? item.sourceType : "custom",
    sourceRef: hasRef ? item.sourceRef : null,
    sourceHref: item.sourceHref !== null && isSitePath(item.sourceHref) ? item.sourceHref : null,
    blankValues: blankValuesOf(item.blankValues),
    memo: item.memo,
  };
}
