import { CopyButton } from "@/components/content/CopyButton";

interface PromptBlockProps {
  /** 블록 위 작은 제목. 질문글은 '제가 보낸 프롬프트', 그 밖은 '프롬프트' */
  label: string;
  text: string;
}

/**
 * 왼쪽 파란 막대 + 표면색 상자. 맨 오른쪽 위에 복사 버튼(시안 147:487).
 * 모노스페이스가 아니고, 줄바꿈은 그대로 보여 준다. 버튼만 클라이언트 컴포넌트다.
 */
export function PromptBlock({ label, text }: PromptBlockProps) {
  return (
    <figure className="flex flex-col gap-4">
      <figcaption className="text-[0.75rem] font-bold leading-none text-text-secondary md:text-[0.8125rem]">
        {label}
      </figcaption>
      <div className="relative">
        <blockquote className="min-h-[3.75rem] whitespace-pre-wrap break-words rounded-control border-l-[3px] border-accent bg-bg-surface py-3.5 pl-4 pr-24 text-[0.875rem] leading-[1.6] text-text-primary md:py-4 md:pl-5 md:pr-28 md:text-[0.9375rem]">
          {text}
        </blockquote>
        <CopyButton
          text={text}
          tool="board"
          size="sm"
          ariaLabel={`${label} 복사`}
          className="absolute right-2 top-2"
        />
      </div>
    </figure>
  );
}
