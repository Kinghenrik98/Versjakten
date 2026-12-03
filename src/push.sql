-- ===== Versjakten BETA: push-notiser (webbapp) =====
-- Kör i Supabase → SQL Editor. Byt <NOTIFY_SECRET> mot samma hemlighet som Edge Function-hemligheten NOTIFY_SECRET
-- (hemligheten ligger bara i Supabase, aldrig i repot).
create extension if not exists pg_net;
create extension if not exists pg_cron;

create table if not exists push_subs (
  id bigint generated always as identity primary key,
  profile_id uuid not null references profiles(id) on delete cascade,
  endpoint text unique not null,
  p256dh text not null,
  auth text not null,
  daily boolean not null default true,
  created_at timestamptz not null default now()
);
alter table push_subs enable row level security;
revoke all on push_subs from anon, authenticated;

create or replace function save_push(p_code text, p_endpoint text, p_p256dh text, p_auth text, p_daily boolean default true)
returns text language plpgsql security definer set search_path = public as $$
declare v uuid;
begin
  select id into v from profiles where code = upper(btrim(p_code));
  if v is null then raise exception 'Okänd kod'; end if;
  if length(p_endpoint) > 1000 or p_endpoint !~ '^https://' then raise exception 'Ogiltig'; end if;
  insert into push_subs(profile_id, endpoint, p256dh, auth, daily) values (v, p_endpoint, p_p256dh, p_auth, p_daily)
  on conflict (endpoint) do update set profile_id = v, p256dh = excluded.p256dh, auth = excluded.auth, daily = excluded.daily;
  return 'ok';
end $$;

create or replace function delete_push(p_code text, p_endpoint text)
returns text language plpgsql security definer set search_path = public as $$
declare v uuid;
begin
  select id into v from profiles where code = upper(btrim(p_code));
  if v is null then raise exception 'Okänd kod'; end if;
  delete from push_subs where endpoint = p_endpoint and profile_id = v;
  return 'ok';
end $$;
grant execute on function save_push(text,text,text,text,boolean), delete_push(text,text) to anon, authenticated;

-- hemligheten som databasen skickar med till Edge Function "notify"
do $$ begin
  if not exists (select 1 from vault.secrets where name = 'notify_secret') then
    perform vault.create_secret('<NOTIFY_SECRET>', 'notify_secret');
  end if;
end $$;

create or replace function notify_push(p_body jsonb) returns void language plpgsql security definer set search_path = public as $$
declare s text;
begin
  select decrypted_secret into s from vault.decrypted_secrets where name = 'notify_secret';
  perform net.http_post(
    url := 'https://qccrlaxzfiddgfsxozim.supabase.co/functions/v1/notify',
    body := p_body || jsonb_build_object('secret', s),
    headers := '{"Content-Type":"application/json"}'::jsonb);
end $$;
revoke execute on function notify_push(jsonb) from anon, authenticated, public;

-- notis när någon blir utmanad till duell
create or replace function duels_notify() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.opponent is not null then perform notify_push(jsonb_build_object('type', 'duel', 'code', new.code)); end if;
  return new;
end $$;
drop trigger if exists duels_notify on duels;
create trigger duels_notify after insert on duels for each row execute function duels_notify();

-- dagens vers kl 07:30 svensk vintertid (06:30 UTC) till dem som inte spelat än
select cron.unschedule('versjakten-dagens-vers') where exists (select 1 from cron.job where jobname = 'versjakten-dagens-vers');
select cron.schedule('versjakten-dagens-vers', '30 6 * * *', $$ select notify_push('{"type":"daily"}'::jsonb) $$);
