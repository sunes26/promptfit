export interface LessonTocItem {
  id: string;
  label: string;
}

export interface LessonTocProps {
  items: readonly LessonTocItem[];
}

/** 한 페이지 보기의 오른쪽 "이 페이지에서" 목차(시안 31:328). 앵커 링크만 두고 스크롤 추적은 하지 않는다. */
export function LessonToc({ items }: LessonTocProps) {
  return (
    <aside className="hidden xl:block">
      <nav aria-label="이 페이지에서" className="sticky top-24">
        <p className="pb-1 text-caption font-bold text-text-tertiary">이 페이지에서</p>
        <ul className="flex flex-col">
          {items.map((item) => (
            <li key={item.id}>
              <a
                href={`#${item.id}`}
                className="flex min-h-11 items-center gap-2.5 text-caption text-text-secondary hover:text-accent-strong"
              >
                <span aria-hidden="true" className="h-[18px] w-[3px] shrink-0 rounded-sm bg-border-default" />
                {item.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </aside>
  );
}
