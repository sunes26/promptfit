import { CopyButton } from "@/components/content/CopyButton";
import { BoardSaveButton } from "@/components/vault/BoardSaveButton";

export interface PromptBlockSource {
  postId: number;
  postTitle: string;
}

interface PromptBlockProps {
  /** 블록 위 작은 제목. 질문글은 '제가 보낸 프롬프트', 그 밖은 '프롬프트' */
  label: string;
  text: string;
  /** 주면 복사 버튼 왼쪽에 [저장] 버튼을 둔다(글 상세에서만) */
  source?: PromptBlockSource;
}

/**
 * 왼쪽 파란 막대 + 표면색 상자. 큰 화면에서는 상자 오른쪽 위에 [저장][복사] 버튼(시안 147:487, 162:640),
 * 모바일에서는 버튼 줄을 상자 위 라벨 줄 오른쪽으로 올린다(시안 170:1093). 버튼은 하나씩만 그려 CSS로 자리만 옮긴다.
 * 모노스페이스가 아니고, 줄바꿈은 그대로 보여 준다. 버튼만 클라이언트 컴포넌트다.
 */
export function PromptBlock({ label, text, source }: PromptBlockProps) {
  return (
    <figure className="relative flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <figcaption className="text-[0.75rem] font-bold leading-none text-text-secondary md:text-[0.8125rem]">
          {label}
        </figcaption>
        <div className="flex items-center gap-2 md:absolute md:right-2 md:top-[37px] md:z-10">
          {source ? <BoardSaveButton postId={source.postId} postTitle={source.postTitle} text={text} /> : null}
          <CopyButton text={text} tool="board" size="sm" ariaLabel={`${label} 복사`} />
        </div>
      </div>
      <blockquote
        className={`min-h-[3.75rem] whitespace-pre-wrap break-words rounded-control border-l-[3px] border-accent bg-bg-surface py-3.5 pl-4 pr-4 text-[0.875rem] leading-[1.6] text-text-primary md:py-4 md:pl-5 md:text-[0.9375rem] ${
          source ? "md:pr-[184px]" : "md:pr-28"
        }`}
      >
        {text}
      </blockquote>
    </figure>
  );
}
