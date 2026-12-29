-- Supabase SQL Editor에서 한 번 실행합니다. 기존 표와 겹치지 않게 dal_ 을 붙였습니다.
create table if not exists public.dal_visits(
  id bigint generated always as identity primary key, -- Table Editor에서 행을 지우려면 필요
  at timestamptz not null default now(), name text not null, ip text not null default '', agent text not null default '');
create table if not exists public.dal_checks(
  item text not null, name text not null, primary key(item,name));

-- 정책 없이 RLS를 켜서 Edge Function(비밀 키)만 읽고 쓸 수 있게 합니다.
alter table public.dal_visits enable row level security;
alter table public.dal_checks enable row level security;
revoke all on public.dal_visits, public.dal_checks from anon, authenticated;
grant select, insert, delete on public.dal_visits, public.dal_checks to service_role;

drop function if exists public.dal_counts(text);
create function public.dal_counts(p_name text)
returns table(item text, n bigint, mine boolean, names text[]) language sql stable as
$$ select c.item, count(*), bool_or(c.name=p_name), array_agg(c.name order by c.name) from public.dal_checks c group by c.item $$;
revoke execute on function public.dal_counts(text) from public, anon, authenticated;
grant execute on function public.dal_counts(text) to service_role;

-- 접속을 허용할 이름. Table Editor에서 넣고 지웁니다. 비어 있으면 제한하지 않습니다.
create table if not exists public.dal_members(name text primary key);
alter table public.dal_members enable row level security;
revoke all on public.dal_members from anon, authenticated;
grant select on public.dal_members to service_role;
