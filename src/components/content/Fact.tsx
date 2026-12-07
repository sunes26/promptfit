import { FactStamp } from "@/components/content/FactStamp";
import { getFactPolicy, requireFact } from "@/lib/content/facts";

export interface FactProps {
  /** content/facts/facts.json 의 id. 문자열로 직접 쓴다(빌드 검사가 읽는다) */
  id: string;
  /** false면 확인일 배지를 숨긴다(같은 표 안에서 반복될 때만). 기본은 표시 */
  stamp?: boolean;
}

/**
 * 본문에서 사실 값을 불러온다: <Fact id="claude.free.limit" />.
 * 서버 컴포넌트라 값 글자는 HTML에 그대로 들어간다. 없는 id·신뢰도 L이면 던져 빌드가 실패한다.
 * 낡음 판단은 클라이언트 섬(FactStamp)이 한다.
 */
export function Fact({ id, stamp = true }: FactProps) {
  const fact = requireFact(id);
  const { warnAfterDays, reportAfterDays } = getFactPolicy();
  return (
    <span data-fact={fact.id}>
      {fact.value}
      {stamp ? (
        <FactStamp
          verifiedAt={fact.verifiedAt}
          confidence={fact.confidence as "H" | "M"}
          observedPlan={fact.observedPlan}
          warnAfterDays={warnAfterDays}
          reportAfterDays={reportAfterDays}
        />
      ) : null}
    </span>
  );
}
