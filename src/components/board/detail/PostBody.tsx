import { parseBody } from "@/lib/board/body-format";
import { getPromptLabel } from "@/lib/board/format";
import type { BoardPost } from "@/lib/board/schema";
import { PromptBlock } from "./PromptBlock";
import { RichBody } from "./RichBody";

interface PostBodyProps {
  post: BoardPost;
}

/** 본문(툴바 서식 해석) → 별도 프롬프트 블록(있을 때만). HTML 문자열은 만들지 않는다(주입 없음). */
export function PostBody({ post }: PostBodyProps) {
  const promptLabel = getPromptLabel(post.category);
  const source = { postId: post.id, postTitle: post.title };
  return (
    <div className="flex flex-col gap-4 px-5 py-6 text-[0.9375rem] leading-[1.65] text-text-primary md:gap-5 md:px-0 md:py-8 md:text-[1rem] md:leading-[1.7]">
      <RichBody
        blocks={parseBody(post.bodyRaw ?? post.body.join("\n"))}
        promptLabel={promptLabel}
        source={source}
      />
      {post.promptBlock ? <PromptBlock label={promptLabel} text={post.promptBlock} source={source} /> : null}
    </div>
  );
}
