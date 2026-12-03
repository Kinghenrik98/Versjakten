-- ===== Versjakten: valbar tid för "Dagens vers"-notisen (standard 08:00 svensk tid) =====
alter table push_subs add column if not exists notify_time text not null default '08:00';
alter table push_subs add column if not exists last_daily date;
update push_subs set notify_time = '08:00' where notify_time is null;

create or replace function push_now_sthlm() returns text language sql stable as $$
  select to_char(now() at time zone 'Europe/Stockholm', 'HH24:MI') $$;

drop function if exists save_push(text,text,text,text,boolean);
create or replace function save_push(p_code text, p_endpoint text, p_p256dh text, p_auth text, p_daily boolean default true, p_time text default null)
returns text language plpgsql security definer set search_path = public as $$
declare v uuid; t text := coalesce(p_time, '08:00');
begin
  select id into v from profiles where code = upper(btrim(p_code));
  if v is null then raise exception 'Okänd kod'; end if;
  if length(p_endpoint) > 1000 or p_endpoint !~ '^https://' then raise exception 'Ogiltig'; end if;
  if t !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' then raise exception 'Ogiltig tid'; end if;
  insert into push_subs(profile_id, endpoint, p256dh, auth, daily, notify_time, last_daily)
    values (v, p_endpoint, p_p256dh, p_auth, p_daily, t,
            case when t <= push_now_sthlm() then (now() at time zone 'Europe/Stockholm')::date end)
  on conflict (endpoint) do update set profile_id = v, p256dh = excluded.p256dh, auth = excluded.auth, daily = excluded.daily,
    notify_time = case when p_time is null then push_subs.notify_time else excluded.notify_time end;
  return 'ok';
end $$;

create or replace function set_push_time(p_code text, p_endpoint text, p_time text, p_daily boolean default true)
returns text language plpgsql security definer set search_path = public as $$
declare v uuid;
begin
  select id into v from profiles where code = upper(btrim(p_code));
  if v is null then raise exception 'Okänd kod'; end if;
  if p_time !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' then raise exception 'Ogiltig tid'; end if;
  update push_subs set notify_time = p_time, daily = p_daily,
    last_daily = case when p_time <= push_now_sthlm() then (now() at time zone 'Europe/Stockholm')::date else null end
    where endpoint = p_endpoint and profile_id = v;
  return 'ok';
end $$;

create or replace function my_push(p_code text, p_endpoint text)
returns json language plpgsql security definer set search_path = public as $$
declare v uuid; r push_subs;
begin
  select id into v from profiles where code = upper(btrim(p_code));
  if v is null then raise exception 'Okänd kod'; end if;
  select * into r from push_subs where endpoint = p_endpoint and profile_id = v;
  if r.id is null then return null; end if;
  return json_build_object('time', r.notify_time, 'daily', r.daily);
end $$;
-- befintliga prenumerationer: ingen notis i efterhand idag
update push_subs set last_daily = (now() at time zone 'Europe/Stockholm')::date where last_daily is null and notify_time <= push_now_sthlm();
grant execute on function save_push(text,text,text,text,boolean,text), set_push_time(text,text,text,boolean), my_push(text,text) to anon, authenticated;

-- kolla var 15:e minut vem som ska ha sin notis
select cron.unschedule('versjakten-dagens-vers') where exists (select 1 from cron.job where jobname = 'versjakten-dagens-vers');
select cron.schedule('versjakten-dagens-vers', '*/15 * * * *', $$ select notify_push('{"type":"daily"}'::jsonb) $$);
