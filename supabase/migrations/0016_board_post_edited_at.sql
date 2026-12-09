-- 0016_board_post_edited_at: 글 '수정됨' 표시용 전용 열
-- (0015는 관리자 세션이 쓸 번호라 비워 둔다.)
--
-- 왜 updated_at이 아닌가: updated_at은 조회수·추천 수·댓글 수 갱신, 운영자 숨김 같은 모든 UPDATE에서 바뀐다.
-- '수정됨'은 작성자가 제목·본문을 직접 바꿨을 때만 보여야 하므로 전용 열을 둔다.
--
-- 규칙
--  - 열은 null 허용. null이면 한 번도 수정하지 않은 글이다. 기존 글은 모두 null로 시작한다.
--  - 트리거는 title / body / prompt_block 중 하나가 실제로 달라졌고, 바꾼 사람이 글쓴이 본인일 때만 now()를 넣는다.
--    상태(status)·집계(views, likes_count, comment_count)·운영자(admin_set_post_status) 변경은 건드리지 않는다.
--  - edited_at은 사용자 열 권한(grant update (title, body, prompt_block, status))에 넣지 않는다. 클라이언트가 직접 쓸 수 없다.
-- 추가적·멱등적 변경만 한다(add column if not exists / create or replace / drop trigger if exists + create).

alter table public.board_posts add column if not exists edited_at timestamptz;

create or replace function private.mark_post_edited()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (
    new.title is distinct from old.title
    or new.body is distinct from old.body
    or new.prompt_block is distinct from old.prompt_block
  ) and old.author_id = (select auth.uid()) then
    new.edited_at := now();
  end if;
  return new;
end;
$$;
revoke all on function private.mark_post_edited() from public, anon, authenticated;

drop trigger if exists board_posts_mark_edited on public.board_posts;
create trigger board_posts_mark_edited
  before update of title, body, prompt_block on public.board_posts
  for each row execute function private.mark_post_edited();
