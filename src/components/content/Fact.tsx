import { requireFact } from "@/lib/content/facts";

export interface FactProps {
  /** content/facts/facts.json 의 id. 문자열로 직접 쓴다(빌드 검사가 읽는다) */
  id: string;
  /** 예전 확인일 배지 스위치. 배지를 더는 그리지 않아 무시한다(기존 MDX 호환용) */
  stamp?: boolean;
}

/**
 * 본문에서 사실 값을 불러온다: <Fact id="claude.free.limit" />.
 * 서버 컴포넌트라 값 글자는 HTML에 그대로 들어간다. 없는 id·신뢰도 L이면 던져 빌드가 실패한다.
 * 확인일·참고용 배지는 본문에 보이지 않는다(확인일은 facts.json에서 관리).
 */
export function Fact({ id }: FactProps) {
  const fact = requireFact(id);
  return <span data-fact={fact.id}>{fact.value}</span>;
}
