import { describe, expect, it } from "vitest";
import { buildCommentTree, splitCommentDate } from "./comment-tree";
import { makeComment } from "./fixtures";

describe("buildCommentTree", () => {
  it("nests replies under their parent and keeps order", () => {
    const comments = [
      makeComment({ id: 1 }),
      makeComment({ id: 2, replyTo: 1 }),
      makeComment({ id: 3 }),
      makeComment({ id: 4, replyTo: 1 }),
    ];
    const tree = buildCommentTree(comments);
    expect(tree.map((n) => n.comment.id)).toEqual([1, 3]);
    expect(tree[0].replies.map((r) => r.id)).toEqual([2, 4]);
    expect(tree[1].replies).toEqual([]);
  });

  it("promotes replies whose parent is missing or itself a reply", () => {
    const tree = buildCommentTree([
      makeComment({ id: 1 }),
      makeComment({ id: 2, replyTo: 1 }),
      makeComment({ id: 3, replyTo: 2 }),
      makeComment({ id: 4, replyTo: 99 }),
    ]);
    expect(tree.map((n) => n.comment.id)).toEqual([1, 3, 4]);
    expect(tree[0].replies.map((r) => r.id)).toEqual([2]);
  });

  it("does not mutate the input", () => {
    const comments = Object.freeze([makeComment({ id: 1 }), makeComment({ id: 2, replyTo: 1 })]);
    expect(() => buildCommentTree(comments)).not.toThrow();
  });
});

describe("splitCommentDate", () => {
  it("splits date and time", () => {
    expect(splitCommentDate("2026-12-09T09:58")).toEqual({ date: "12.09", time: "09:58" });
  });
  it("falls back to the raw text", () => {
    expect(splitCommentDate("어제")).toEqual({ date: "", time: "어제" });
  });
});
