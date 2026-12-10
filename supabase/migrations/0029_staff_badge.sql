-- 0029: 게시판 작성자 옆 '운영진' 배지. 닉네임(예: '운영자')을 흉내 내는 사칭과 구분하려고
--       서버의 역할(profiles.role)을 기준으로 한 불리언 하나만 공개한다.
--   - role 열 자체는 여전히 anon·authenticated에 열지 않는다(0001). 공개하는 것은 is_staff 하나.
--   - 저장 생성 열이라 누구도 직접 쓸 수 없고, role·deleted_at이 바뀌면 자동으로 따라간다.
--   - 탈퇴한 계정(deleted_at 있음)은 역할과 무관하게 false.
--   - 0027에서 회수한 설정 열(notify_*, nickname_changed_at) 권한은 건드리지 않는다.

alter table public.profiles
  add column is_staff boolean
    generated always as (role in ('moderator', 'admin') and deleted_at is null) stored;

comment on column public.profiles.is_staff is
  '게시판 운영진 배지용. role이 moderator/admin이고 탈퇴하지 않았으면 true. 읽기 전용(생성 열).';

grant select (is_staff) on public.profiles to anon, authenticated;
