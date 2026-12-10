import { getSiteSettings } from "@/lib/site-settings-server";
import { getWriteBan } from "@/lib/board/write-ban-status";
import type { Metadata } from "next";
import { io } from "next/cache";
import { notFound } from "next/navigation";
import { cache } from "react";
import { PostDetail } from "@/components/board/detail/PostDetail";
import { parseBoardPostId } from "@/components/board/detail/post-id";
import { boardPostPath } from "@/lib/board";
import { getBoardRepository } from "@/lib/board/repository";
import { boardPostRobots } from "@/lib/board/seo-robots";
import { BoardJsonLd } from "@/lib/board/BoardJsonLd";
import { boardPostDescription } from "@/lib/board/post-summary";
import type { BoardPost } from "@/lib/board/schema";
import { pageOpenGraph } from "@/lib/seo/open-graph";

interface PageProps {
  params: Promise<{ id: string }>;
}

/**
 * 글은 DB에서 읽고 로그인 상태(쿠키)에 따라 버튼이 달라지므로 요청마다 그린다.
 * 없는 id와 숫자가 아닌 id는 notFound()로 404를 돌려준다.
 */
export const instant = false;

const RELATED_LIMIT = 3;

/** 한 요청 안에서 저장소와 글 조회를 한 번만 한다(generateMetadata와 본문이 같이 쓴다). */
const requestRepository = cache(getBoardRepository);

const loadPost = cache(async (rawId: string): Promise<BoardPost | undefined> => {
  const id = parseBoardPostId(rawId);
  if (id === undefined) return undefined;
  // DB 읽기는 프리렌더에 들어가면 안 되므로 요청 시점까지 기다린다(저장소가 오류로 삼키기 전에).
  await io();
  return requestRepository().getPost(id);
});

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const post = await loadPost(id);
  if (!post) notFound();
  // 루트 title 템플릿(`%s | 프롬핏`)이 사이트명을 붙이므로 글 제목만 둔다.
  const title = post.title;
  const description = boardPostDescription(post);
  const path = boardPostPath(post.id);
  return {
    title,
    description,
    alternates: { canonical: path },
    robots: boardPostRobots(),
    ...pageOpenGraph({ path, title, description, type: "article" }),
  };
}

export default async function BoardPostPage({ params }: PageProps) {
  const { id } = await params;
  const post = await loadPost(id);
  if (!post) notFound();
  const repo = requestRepository();
  // 공지는 분류 목록이 없어서 '같은 분류의 인기 글'을 보여 주지 않는다.
  // 관련 글은 곁가지라 조회가 실패해도 본문은 보여 주고 목록만 비운다.
  const [{ prev, next }, relatedResult, viewer] = await Promise.all([
    repo.getAdjacentPosts(post.id),
    post.category === "notice"
      ? Promise.resolve(undefined)
      : repo.queryPosts({ category: post.category, sort: "popular", page: 1 }).catch(() => undefined),
    repo.getViewerState(post.id),
  ]);
  const { features } = await getSiteSettings();
  const writeBan = viewer.loggedIn ? await getWriteBan() : null;
  const related = (relatedResult?.posts ?? []).filter((p) => p.id !== post.id).slice(0, RELATED_LIMIT);
  return (
    <>
      <BoardJsonLd post={post} />
      <PostDetail post={post} prev={prev} next={next} related={related} viewer={viewer} writeBan={writeBan} writeClosed={!features.board_write} />
    </>
  );
}
