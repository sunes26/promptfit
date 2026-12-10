-- 0033: 게시판 검색 + 이미지 첨부.
--
-- [검색]
--   - 제목·본문 부분 일치(ILIKE '%낱말%'). 한국어는 조사가 붙어도("프롬프트를") 부분 일치라 그대로 찾힌다.
--   - pg_trgm GIN 색인(보이는 글만)으로 3글자 이상 낱말은 색인을 탄다. 1~2글자는 순차 검색(글 수가 적어 문제없음).
--   - public.board_search_posts는 security invoker라 board_posts의 RLS(보이는 글만)가 그대로 걸린다.
--     함수 안에서도 status = 'visible'을 한 번 더 건다. 숨김·삭제 글은 결과에 나오지 않는다.
--   - 낱말은 공백으로 나눠 최대 5개, 모두 들어 있어야(AND) 한다. %, _, \ 는 글자 그대로 찾는다.
--
-- [이미지]
--   - 버킷 board-images는 비공개. 화면은 /api/board/images/<id>.<ext> 경로로 받는다(같은 출처, CSP 변경 없음).
--     그 경로는 요청한 사람의 세션으로 내려받아서 아래 RLS가 볼 수 있는지 정한다.
--   - 볼 수 있는 경우: 올린 본인, 또는 그 이미지가 붙은 글이 지금 보이는 상태(visible).
--     글이 숨김(신고 누적·관리자)·삭제되면 다른 사람은 바로 못 본다. 복구하면 다시 보인다.
--   - 올리기: 로그인·메일 인증·글쓰기 제한 아님·글쓰기 스위치 켜짐(운영진은 예외)·붙지 않은 이미지 30장 미만.
--     먼저 board_images 행을 만들고(경로가 정해짐), 그 경로에만 파일을 올릴 수 있다(본인 폴더 = 회원 id).
--   - 글에 붙이기: 글 저장(작성·수정) 때 트리거가 본문 속 이미지 주소를 찾아 post_id를 채운다(본인 이미지만, 글당 10장).
--   - 정리(파일 삭제)는 서버 예약 작업(service_role, Storage API)이 한다: 24시간 지나도 글에 안 붙은 이미지,
--     보관 기간이 지나 내용이 지워진(purged) 글의 이미지. SQL로 storage.objects를 직접 지우지 않는다.

-- 1) 검색 ------------------------------------------------------------------------------
create extension if not exists pg_trgm with schema extensions;

create index board_posts_title_trgm_idx on public.board_posts
  using gin (title extensions.gin_trgm_ops) where status = 'visible';
create index board_posts_body_trgm_idx on public.board_posts
  using gin (body extensions.gin_trgm_ops) where status = 'visible';

create function public.board_search_posts(p_query text)
returns setof public.board_posts
language sql
stable
security invoker
set search_path = ''
as $$
  with terms as (
    select replace(replace(replace(t.term, '\', '\\'), '%', '\%'), '_', '\_') as pattern
      from unnest((regexp_split_to_array(btrim(p_query), '\s+'))[1:5]) as t(term)
     where t.term <> ''
  )
  select p.*
    from public.board_posts p
   where p.status = 'visible'
     and char_length(btrim(coalesce(p_query, ''))) between 1 and 50
     and not exists (
       select 1 from terms
        where not (p.title ilike '%' || terms.pattern || '%' or p.body ilike '%' || terms.pattern || '%')
     );
$$;
revoke all on function public.board_search_posts(text) from public;
grant execute on function public.board_search_posts(text) to anon, authenticated;

-- 2) 이미지 기록 표 ----------------------------------------------------------------------
create table public.board_images (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  ext text not null check (ext in ('jpg', 'png', 'webp', 'gif')),
  bytes integer not null check (bytes between 1 and 5242880),
  post_id bigint references public.board_posts (id) on delete set null,
  created_at timestamptz not null default now(),
  path text generated always as (owner_id::text || '/' || id::text || '.' || ext) stored unique
);

comment on table public.board_images is
  '게시판 첨부 이미지 기록. 파일은 Storage board-images/<path>. 글에 붙으면 post_id가 찬다.';

create index board_images_owner_unattached_idx on public.board_images (owner_id) where post_id is null;
create index board_images_post_idx on public.board_images (post_id);
create index board_images_created_idx on public.board_images (created_at) where post_id is null;

alter table public.board_images enable row level security;
revoke all on table public.board_images from public, anon, authenticated;
grant select (id, owner_id, ext, bytes, post_id, created_at, path) on public.board_images to anon, authenticated;
grant insert (id, owner_id, ext, bytes) on public.board_images to authenticated;

-- 올릴 수 있는지(본인 기준). 정책 안에서 같은 표를 세려고 security definer로 둔다.
create function private.can_upload_board_image()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select (select auth.uid()) is not null
     and private.is_email_confirmed()
     and not private.is_write_banned()
     and (private.feature_enabled('board_write') or private.is_staff_id((select auth.uid())))
     and (select count(*) from public.board_images i
           where i.owner_id = (select auth.uid()) and i.post_id is null) < 30;
$$;
revoke all on function private.can_upload_board_image() from public, anon;
grant execute on function private.can_upload_board_image() to authenticated;

create policy board_images_select_readable on public.board_images
  for select to anon, authenticated
  using (
    owner_id = (select auth.uid())
    or exists (select 1 from public.board_posts p where p.id = post_id and p.status = 'visible')
  );

create policy board_images_insert_own on public.board_images
  for insert to authenticated
  with check (
    owner_id = (select auth.uid())
    and post_id is null
    and (select private.can_upload_board_image())
  );

-- 글 저장 때 본문 속 이미지 주소를 찾아 글에 붙인다. 남의 이미지·이미 다른 글에 붙은 이미지는 건드리지 않는다.
create function private.attach_board_images()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ids uuid[];
begin
  select (array_agg(distinct m[1]::uuid))[1:10]
    into v_ids
    from regexp_matches(
      coalesce(new.body, ''),
      '/api/board/images/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\.(?:jpg|png|webp|gif)',
      'g'
    ) as m;
  if v_ids is not null then
    update public.board_images
       set post_id = new.id
     where id = any (v_ids)
       and owner_id = new.author_id
       and post_id is null;
  end if;
  return null;
end;
$$;
revoke all on function private.attach_board_images() from public, anon, authenticated;

create trigger board_posts_attach_images
  after insert or update of body on public.board_posts
  for each row execute function private.attach_board_images();

-- 3) Storage 버킷과 정책 ------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('board-images', 'board-images', false, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/gif']);

-- 쓰기: 먼저 만든 본인 board_images 행의 경로에만. 경로 첫 폴더가 곧 회원 id다.
create policy board_images_objects_insert_own on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'board-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and exists (
      select 1 from public.board_images i
       where i.path = name and i.owner_id = (select auth.uid())
    )
  );

-- 읽기: board_images 행을 볼 수 있는 사람만(위 select 정책이 판단). 목록 조회도 같은 범위로 묶인다.
create policy board_images_objects_select_readable on storage.objects
  for select to anon, authenticated
  using (
    bucket_id = 'board-images'
    and exists (select 1 from public.board_images i where i.path = name)
  );
