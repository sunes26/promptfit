import { parseNewsId } from "@/lib/news";

/** "07"처럼 정규형(String(id))이 아닌 주소는 중복 URL이 되므로 거른다. */
export function parseCanonicalNewsId(raw: string): number | undefined {
  const id = parseNewsId(raw);
  return id !== undefined && String(id) === raw ? id : undefined;
}
