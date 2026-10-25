import { TocList, type TocItem } from "./TocList";

export interface GuideTocProps {
  headings: readonly TocItem[];
}

/** 데스크톱 오른쪽 목차. 읽은 정도 추적은 P5에서 붙인다. */
export function GuideToc({ headings }: GuideTocProps) {
  if (headings.length === 0) return null;
  return (
    <div className="sticky top-[84px]">
      <TocList items={headings} percent={0} />
    </div>
  );
}
