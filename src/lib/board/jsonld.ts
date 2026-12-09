import { absoluteUrl, breadcrumbJsonLd } from "@/lib/seo/jsonld";
import { SITE } from "@/lib/site";
import { BOARD_BASE_PATH, boardPostPath } from "./constants";
import { getCategoryLabel } from "./format";
import { boardPostText } from "./post-summary";
import type { BoardPost } from "./schema";

/** 구조화 데이터 text의 최대 길이. 본문 전체를 복제하지 않는다. */
const TEXT_MAX = 500;
/** 글의 postedAt은 KST 표기라 오프셋을 붙여 ISO 8601로 만든다. */
const KST_OFFSET = "+09:00";
const SCHEMA = "https://schema.org";

export type JsonLdNode = Record<string, unknown>;

function counter(action: string, count: number): JsonLdNode {
  return {
    "@type": "InteractionCounter",
    interactionType: `${SCHEMA}/${action}`,
    userInteractionCount: count,
  };
}

function forumPosting(post: BoardPost): JsonLdNode {
  const url = absoluteUrl(boardPostPath(post.id));
  const text = boardPostText(post, TEXT_MAX);
  return {
    "@context": SCHEMA,
    "@type": "DiscussionForumPosting",
    "@id": url,
    url,
    mainEntityOfPage: url,
    headline: post.title,
    ...(text ? { text } : {}),
    author: { "@type": "Person", name: post.author },
    // 수정 시각은 데이터에 없으므로 dateModified는 넣지 않는다.
    datePublished: `${post.postedAt}:00${KST_OFFSET}`,
    inLanguage: "ko-KR",
    articleSection: getCategoryLabel(post.category),
    commentCount: post.commentCount,
    interactionStatistic: [
      counter("CommentAction", post.commentCount),
      counter("LikeAction", post.likes),
      counter("ViewAction", post.views),
    ],
  };
}

/** 글 상세의 구조화 데이터: DiscussionForumPosting + BreadcrumbList(프롬핏 > 게시판 > 글). */
export function boardPostJsonLd(post: BoardPost): JsonLdNode[] {
  return [
    forumPosting(post),
    breadcrumbJsonLd([
      { name: SITE.name, path: "/" },
      { name: "게시판", path: BOARD_BASE_PATH },
      { name: post.title, path: boardPostPath(post.id) },
    ]) as JsonLdNode,
  ];
}

const ESCAPES: Readonly<Record<string, string>> = {
  "<": "\\u003c",
  ">": "\\u003e",
  "&": "\\u0026",
  "\u2028": "\\u2028",
  "\u2029": "\\u2029",
};

/**
 * <script type="application/ld+json">에 그대로 넣을 문자열.
 * 제목·본문·닉네임은 사용자 입력이라 `</script>`, `<!--` 같은 주입이 가능하므로
 * HTML에서 위험한 문자와 JS 줄 구분 문자를 유니코드 이스케이프로 바꾼다(JSON으로는 같은 값).
 */
export function serializeBoardJsonLd(data: object): string {
  return JSON.stringify(data).replace(/[<>&\u2028\u2029]/g, (ch) => ESCAPES[ch] ?? ch);
}
