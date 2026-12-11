import { VAULT_LIMITS } from "./types";

/*
 * 출처 키(source_ref). 같은 출처를 두 번 저장하지 않게(DB 부분 유일 인덱스) 하고,
 * 로그인할 때 비회원 항목과 계정 항목을 맞추는 기준이다.
 */

export function templateSourceRef(promptId: string): string {
  return promptId.slice(0, VAULT_LIMITS.sourceRef);
}

/** 글 지문(FNV-1a 32비트 + 길이). 같은 글이면 같은 값. */
function textHash(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return `${text.length.toString(36)}-${(h >>> 0).toString(36)}`;
}

/** `<머리>:<키>:<글 지문>`. 키만 잘라 전체가 200자를 넘지 않게 한다. */
function hashedRef(prefix: string, key: string, text: string): string {
  const hash = textHash(text.trim());
  const room = VAULT_LIMITS.sourceRef - prefix.length - hash.length - 1;
  return `${prefix}${key.slice(0, room)}:${hash}`;
}

/** 강의 안 프롬프트 예시는 한 강에 여러 개라 강 id + 글 지문으로 가른다. */
export function lessonSourceRef(lessonId: string, text: string): string {
  return hashedRef("lesson:", lessonId, text);
}

/** 게시판 글 하나에 프롬프트 상자가 여러 개일 수 있어 글 번호 + 글 지문으로 가른다. */
export function boardSourceRef(postId: number, text: string): string {
  return hashedRef("post:", String(postId), text);
}
