import { stripFormat } from "./body-format";
import { getCategoryLabel } from "./format";
import type { BoardPost } from "./schema";

const DESCRIPTION_MAX = 120;

function normalize(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

/** 서식 기호를 뺀 문단들. */
function plainParagraphs(post: BoardPost): string[] {
  return post.body.map((paragraph) => normalize(stripFormat(paragraph))).filter(Boolean);
}

function clip(text: string, max: number): string {
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

/**
 * 메타 description. 본문의 첫 비어 있지 않은 문단을 길이에 맞춰 쓰고,
 * 본문이 비어 있으면 빈 문자열 대신 '분류 · 제목'으로 대신한다.
 */
export function boardPostDescription(post: BoardPost): string {
  const first = plainParagraphs(post)[0];
  return clip(first ?? `${getCategoryLabel(post.category)} · ${normalize(post.title)}`, DESCRIPTION_MAX);
}

/** 구조화 데이터의 text. 문단을 공백으로 이어 max자(말줄임 없이)까지 자른다. */
export function boardPostText(post: BoardPost, max: number): string {
  return plainParagraphs(post).join(" ").slice(0, max);
}
