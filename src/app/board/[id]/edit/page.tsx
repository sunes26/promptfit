import { WriteBanNotice } from "@/components/board/WriteBanNotice";
import { getWriteBan } from "@/lib/board/write-ban-status";
import type { Metadata } from "next";
import { io } from "next/cache";
import { notFound, redirect } from "next/navigation";
import { Container } from "@/components/layout/Container";
import { EditForm } from "@/components/board/write/EditForm";
import { EditPageHead } from "@/components/board/write/EditPageHead";
import { WriteSideGuide } from "@/components/board/write/WriteSideGuide";
import { parseBoardPostId } from "@/components/board/detail/post-id";
import { resolveAnonymousClient, getSessionUser } from "@/lib/board/action-context";
import { boardEditPath } from "@/lib/board/constants";
import { loadEditablePost } from "@/lib/board/edit-source";
import { loginHref } from "@/lib/board/login-href";

interface PageProps {
  params: Promise<{ id: string }>;
}

/** 로그인과 작성자를 쿠키로 확인하므로 요청마다 그린다. */
export const instant = false;

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  // 숫자가 아닌 주소는 본문과 같이 404로 보낸다.
  if (parseBoardPostId(id) === undefined) notFound();
  return { title: "글 수정 | 게시판", robots: { index: false, follow: false } };
}

/**
 * 내 글 수정. 로그인하지 않았으면 로그인으로, 글이 없거나 삭제됐거나 내 글이 아니면 404를 보인다
 * (남의 글이 있는지 알려 주지 않도록 '내 글이 아님'과 '없음'을 구분하지 않는다).
 */
export default async function BoardEditPage({ params }: PageProps) {
  const { id: rawId } = await params;
  const id = parseBoardPostId(rawId);
  if (id === undefined) notFound();
  await io();
  const user = await getSessionUser();
  if (!user) redirect(loginHref(boardEditPath(id)));
  const supabase = await resolveAnonymousClient();
  const post = supabase ? await loadEditablePost(supabase, id, user.id) : null;
  if (!post) notFound();
  const ban = await getWriteBan();

  return (
    <Container as="div" className="pb-16 pt-8 md:pb-20 md:pt-11">
      <div className="grid gap-9 lg:grid-cols-[minmax(0,1fr)_296px]">
        <div className="flex min-w-0 flex-col gap-5">
          <EditPageHead postId={post.id} />
          {ban ? <WriteBanNotice ban={ban} place="write" /> : <EditForm post={post} />}
        </div>
        <WriteSideGuide />
      </div>
    </Container>
  );
}
