import type { ReactNode } from "react";
import { TermButton } from "@/components/content/TermButton";
import { requireGlossaryTerm } from "@/lib/content/glossary";

export interface TermProps {
  /** content/glossary.json 의 id. 문자열로 직접 쓴다(빌드 검사가 읽는다) */
  id: string;
  /** 본문에 보일 글. 없으면 쉬운 말(plain)을 쓴다 */
  children?: ReactNode;
}

/**
 * 본문의 용어에 눌러서 보는 풀이를 단다: `<Term id="token">글자 조각</Term>`.
 * 강의마다 처음 나올 때 한 번만 감싼다. 서버 컴포넌트라 글은 HTML에 그대로 들어간다.
 * 없는 id면 던져 빌드가 실패한다.
 */
export function Term({ id, children }: TermProps) {
  const t = requireGlossaryTerm(id);
  return (
    <TermButton id={t.id} plain={t.plain} term={t.term} body={t.body}>
      {children ?? t.plain}
    </TermButton>
  );
}
