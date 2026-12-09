import { describe, expect, it } from "vitest";
import { boardPostJsonLd, serializeBoardJsonLd } from "./jsonld";
import type { BoardPost } from "./schema";

function post(over: Partial<BoardPost> = {}): BoardPost {
  return {
    id: 12,
    category: "prompt",
    title: "회의록 요약 프롬프트",
    author: "하늘",
    postedAt: "2026-12-09T09:41",
    views: 120,
    likes: 8,
    commentCount: 3,
    body: ["회의록을 세 줄로 줄여 주는 프롬프트예요.", "써 보세요."],
    comments: [],
    ...over,
  };
}

type Node = Record<string, unknown>;

describe("boardPostJsonLd", () => {
  const [forum, crumbs] = boardPostJsonLd(post()) as [Node, Node];

  it("DiscussionForumPosting의 실제 필드만 담는다", () => {
    expect(forum["@context"]).toBe("https://schema.org");
    expect(forum["@type"]).toBe("DiscussionForumPosting");
    expect(forum.headline).toBe("회의록 요약 프롬프트");
    expect(forum.text).toBe("회의록을 세 줄로 줄여 주는 프롬프트예요. 써 보세요.");
    expect(forum.author).toEqual({ "@type": "Person", name: "하늘" });
    expect(forum.datePublished).toBe("2026-12-09T09:41:00+09:00");
    expect(forum.articleSection).toBe("프롬프트 공유");
    expect(forum.commentCount).toBe(3);
    expect(forum.inLanguage).toBe("ko-KR");
    expect(String(forum.url)).toMatch(/^https?:\/\/.+\/board\/12$/);
  });

  it("없는 필드(dateModified 등)는 속성 자체를 생략한다", () => {
    expect("dateModified" in forum).toBe(false);
    expect("image" in forum).toBe(false);
  });

  it("상호작용 통계: 댓글·추천·조회", () => {
    expect(forum.interactionStatistic).toEqual([
      { "@type": "InteractionCounter", interactionType: "https://schema.org/CommentAction", userInteractionCount: 3 },
      { "@type": "InteractionCounter", interactionType: "https://schema.org/LikeAction", userInteractionCount: 8 },
      { "@type": "InteractionCounter", interactionType: "https://schema.org/ViewAction", userInteractionCount: 120 },
    ]);
  });

  it("BreadcrumbList: 프롬핏 > 게시판 > 글", () => {
    expect(crumbs["@type"]).toBe("BreadcrumbList");
    const items = crumbs.itemListElement as Array<Node>;
    expect(items.map((i) => i.name)).toEqual(["프롬핏", "게시판", "회의록 요약 프롬프트"]);
    expect(items.map((i) => i.position)).toEqual([1, 2, 3]);
    expect(String(items[2].item)).toMatch(/\/board\/12$/);
  });

  it("본문이 비면 text를 생략한다", () => {
    const [f] = boardPostJsonLd(post({ body: [""] })) as [Node];
    expect("text" in f).toBe(false);
  });

  it("text는 500자로 자른다", () => {
    const [f] = boardPostJsonLd(post({ body: ["가".repeat(900)] })) as [Node];
    expect(String(f.text).length).toBe(500);
  });

  it("입력 글을 바꾸지 않는다", () => {
    const p = Object.freeze(post());
    expect(() => boardPostJsonLd(p)).not.toThrow();
  });
});

describe("serializeBoardJsonLd (XSS 안전)", () => {
  const evil = post({
    title: '</script><script>alert(1)</script><!-- & "x"',
    author: "<img src=x onerror=alert(1)>  ",
    body: ["</SCRIPT><!--", "a\u2028b\u2029c & d > e"],
  });
  const out = serializeBoardJsonLd(boardPostJsonLd(evil));

  it("< > & U+2028 U+2029가 원문 그대로 나오지 않는다", () => {
    expect(out).not.toMatch(/[<>&\u2028\u2029]/);
    expect(out.toLowerCase()).not.toContain("</script");
    expect(out).not.toContain("<!--");
  });

  it("이스케이프 표기로 나온다", () => {
    expect(out).toContain("\\u003c/script\\u003e");
    expect(out).toContain("\\u0026");
    expect(out).toContain("\\u2028");
    expect(out).toContain("\\u2029");
  });

  it("되돌리면 원문과 같다(JSON으로 유효)", () => {
    const parsed = JSON.parse(out) as Array<Node>;
    expect(parsed[0].headline).toBe(evil.title);
    expect((parsed[0].author as Node).name).toBe(evil.author);
  });
});
