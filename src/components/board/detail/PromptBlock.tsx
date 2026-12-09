interface PromptBlockProps {
  /** 블록 위 작은 제목. 질문글은 '제가 보낸 프롬프트', 그 밖은 '프롬프트' */
  label: string;
  text: string;
}

/**
 * 왼쪽 파란 막대 + 표면색 상자. 시안에 복사 버튼이 없어 두지 않았다.
 * 모노스페이스가 아니고, 줄바꿈은 그대로 보여 준다.
 */
export function PromptBlock({ label, text }: PromptBlockProps) {
  return (
    <figure className="flex flex-col gap-4">
      <figcaption className="text-[0.75rem] font-bold leading-none text-text-secondary md:text-[0.8125rem]">
        {label}
      </figcaption>
      <blockquote className="whitespace-pre-wrap rounded-control border-l-[3px] border-accent bg-bg-surface px-4 py-3.5 text-[0.875rem] leading-[1.6] text-text-primary md:px-5 md:py-4 md:text-[0.9375rem]">
        {text}
      </blockquote>
    </figure>
  );
}
