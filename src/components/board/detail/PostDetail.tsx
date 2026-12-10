import { WriteBanNotice } from "@/components/board/WriteBanNotice";
import type { WriteBan } from "@/lib/board/write-ban";
import { BOARD_CLOSED, ClosedNotice } from "@/components/site/ClosedNotice";
import { Container } from "@/components/layout/Container";
import type { BoardPost } from "@/lib/board/schema";
import { ANONYMOUS_VIEWER, type ViewerState } from "@/lib/board/viewer";
import { AdjacentPosts } from "./AdjacentPosts";
import { CommentForm } from "./CommentForm";
import { CommentList } from "./CommentList";
import { ListActions } from "./ListActions";
import { PostActions } from "./PostActions";
import { PostBody } from "./PostBody";
import { PostBreadcrumb } from "./PostBreadcrumb";
import { PostHeader } from "./PostHeader";
import { RelatedPosts } from "./RelatedPosts";
import { isMine } from "./is-mine";
import { ViewTracker } from "./ViewTracker";

interface PostDetailProps {
  post: BoardPost;
  prev?: BoardPost;
  next?: BoardPost;
  related: readonly BoardPost[];
  /** 지금 보는 사람의 로그인·추천·스크랩 상태. 없으면 비로그인으로 본다. */
  viewer?: ViewerState;
  /** 글쓰기 제한 중이면 댓글 입력 대신 안내를 보여 준다. */
  writeBan?: WriteBan | null;
  /** 관리자가 게시판 글쓰기를 끈 상태. */
  writeClosed?: boolean;
}

/**
 * 게시글 상세 화면 조립. 데이터는 모두 props로 받고, 저장·조회수는 서버 액션을 부르는 하위 클라이언트 컴포넌트가 맡는다.
 * 모바일 시안은 좌우 20 여백 안에서 구분선이 화면 끝까지 닿아서, 본문 열에 -mx-5를 주고 각 구획이 px-5를 가진다.
 * 모바일 시안에 없는 댓글 입력·이전/다음글·사이드는 md/lg에서만 보이게 한다(display:none이라 접근성 트리에도 없다).
 */
export function PostDetail({ post, prev, next, related, viewer = ANONYMOUS_VIEWER, writeBan, writeClosed = false }: PostDetailProps) {
  return (
    <Container className="pb-0 pt-0 md:pb-20 md:pt-9">
      <div className="mx-auto flex max-w-[1200px] gap-9">
        <article className="-mx-5 min-w-0 flex-1 md:mx-0">
          <ViewTracker postId={post.id} />
          <PostBreadcrumb category={post.category} />
          <PostHeader post={post} />
          <PostBody post={post} />
          <PostActions
            postId={post.id}
            likes={post.likes}
            title={post.title}
            viewer={viewer}
            isOwner={isMine(viewer, post.authorId)}
          />
          <CommentList
            postId={post.id}
            comments={post.comments}
            commentCount={post.commentCount}
            viewer={viewer}
          />
          <div className="hidden md:block">
            {writeClosed ? (
              <div className="px-5 pt-6 md:px-0">
                <ClosedNotice {...BOARD_CLOSED} />
              </div>
            ) : writeBan ? (
              <div className="px-5 pt-6 md:px-0">
                <WriteBanNotice ban={writeBan} place="comment" />
              </div>
            ) : (
              <CommentForm postId={post.id} loggedIn={viewer.loggedIn} />
            )}
          </div>
          <AdjacentPosts prev={prev} next={next} className="hidden pt-10 md:block" />
          <ListActions />
        </article>
        <RelatedPosts posts={related} noun={post.category === "question" ? "질문" : "글"} />
      </div>
    </Container>
  );
}
