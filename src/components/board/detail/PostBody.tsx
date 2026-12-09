import type { BoardPost } from "@/lib/board/schema";
import { PromptBlock } from "./PromptBlock";

interface PostBodyProps {
  post: BoardPost;
}

/** 본문 문단 → 프롬프트 블록(있을 때만). 본문은 문단 배열을 <p>로만 그린다(HTML 주입 없음). */
export function PostBody({ post }: PostBodyProps) {
  const promptLabel = post.category === "question" ? "제가 보낸 프롬프트" : "프롬프트";
  return (
    <div className="flex flex-col gap-4 px-5 py-6 text-[0.9375rem] leading-[1.65] text-text-primary md:gap-5 md:px-0 md:py-8 md:text-[1rem] md:leading-[1.7]">
      {post.body.map((paragraph, index) => (
        <p key={index}>{paragraph}</p>
      ))}
      {post.promptBlock ? <PromptBlock label={promptLabel} text={post.promptBlock} /> : null}
    </div>
  );
}
