import "server-only";
import type { ComponentType } from "react";
import type { MDXComponents } from "mdx/types";

/**
 * MDX 본문 컴포넌트를 불러온다. @next/mdx가 빌드 때 컴파일하므로 페이지는 정적으로 남는다.
 * rel은 content 루트 기준 경로(확장자 없음). 예: "courses/beginner/03-be-specific"
 * 프런트매터는 remark-frontmatter가 본문에서 제거한다(정답이 번들에 들어가지 않음).
 */
export type MdxBody = ComponentType<{ components?: MDXComponents }>;

export async function loadMdx(rel: string): Promise<MdxBody> {
  const [type, ...rest] = rel.split("/");
  const tail = rest.join("/");
  // Turbopack이 정적으로 분석할 수 있게 폴더별 템플릿 문자열을 쓴다.
  switch (type) {
    case "courses":
      return (await import(`../../../content/courses/${tail}.mdx`)).default as MdxBody;
    case "guides":
      return (await import(`../../../content/guides/${tail}.mdx`)).default as MdxBody;
    case "prompts":
      return (await import(`../../../content/prompts/${tail}.mdx`)).default as MdxBody;
    default:
      throw new Error(`알 수 없는 콘텐츠 경로: ${rel}`);
  }
}
