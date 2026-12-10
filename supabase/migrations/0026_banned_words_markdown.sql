-- 0026: 서식 기호를 끼워 넣는 금칙어 우회 막기 (예: 금**칙**어, 금[칙](http://…)어)
-- 원문 비교(0025)는 그대로 두고, 서식을 뺀 사본을 한 번 더 비교한다. 그래서 기존에 막던 것은 계속 막는다.
-- 사본에서는 코드블록(``` 줄 사이)과 주소(URL)를 비운다: 거기 있는 식별자(get_money)를 새로 잡지 않기 위해서다.

create function private.strip_format(p_text text) returns text language plpgsql immutable set search_path = '' as $$
declare
  part text;
  lines text[];
  kept text;
  i int;
  j int;
  close_at int;
  out_parts text[] := '{}';
begin
  -- chr(1)은 제목·본문 같은 칸 경계라 칸마다 따로 처리하고 경계를 남긴다.
  foreach part in array string_to_array(coalesce(p_text, ''), chr(1)) loop
    lines := string_to_array(part, E'\n');
    kept := '';
    i := 1;
    while i <= coalesce(array_length(lines, 1), 0) loop
      if lines[i] ~ '^\s*```\s*$' then
        close_at := null;
        for j in i + 1 .. array_length(lines, 1) loop
          if lines[j] ~ '^\s*```\s*$' then
            close_at := j;
            exit;
          end if;
        end loop;
        -- 닫는 줄이 없으면 화면에서도 코드블록이 아니라 글자로 보인다.
        if close_at is not null then
          kept := kept || chr(1);
          i := close_at + 1;
          continue;
        end if;
      end if;
      kept := kept || lines[i] || E'\n';
      i := i + 1;
    end loop;
    -- 링크는 글자만 남기고, 맨 주소는 비우고, 서식 기호를 지운다.
    kept := regexp_replace(kept, '\[([^\]\n]+)\]\(https?://([^ \t\r\n()]|\([^ \t\r\n()]*\))+\)', '\1', 'g');
    kept := regexp_replace(kept, 'https?://[A-Za-z0-9._~:/?#@!$&*+,;=%-]+', chr(1), 'g');
    out_parts := out_parts || regexp_replace(kept, '[][*_~`()#>]+', '', 'g');
  end loop;
  return array_to_string(out_parts, chr(1));
end;
$$;
revoke all on function private.strip_format(text) from public, anon, authenticated;

-- 금칙어 쪽은 서식 기호를 빼지 않는다: 'c#' 같은 단어가 'c'로 줄어 아무 글이나 걸리는 것을 막는다.
create or replace function private.has_banned_word(p_text text, p_mode text) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
      from public.banned_words w,
           (select private.normalize_text(p_text) as plain,
                   private.normalize_text(private.strip_format(p_text)) as bare) c
     where w.mode = p_mode
       and private.normalize_text(w.pattern) <> ''
       and (strpos(c.plain, private.normalize_text(w.pattern)) > 0
         or strpos(c.bare, private.normalize_text(w.pattern)) > 0)
  );
$$;
revoke all on function private.has_banned_word(text, text) from public, anon, authenticated;
