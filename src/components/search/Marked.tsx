import { splitHighlight } from "@/lib/search/highlight";

export interface MarkedProps {
  text: string;
  query: string;
}

/** 검색어와 맞는 부분을 <mark>로 감싼다. */
export function Marked({ text, query }: MarkedProps) {
  return (
    <>
      {splitHighlight(text, query).map((p, i) =>
        p.match ? (
          <mark key={i} className="hl">
            {p.text}
          </mark>
        ) : (
          <span key={i}>{p.text}</span>
        ),
      )}
    </>
  );
}
