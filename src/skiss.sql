-- ===== Versjakten BETA: Rita & gissa – skisser (som Versles "Sketch") =====
-- Man ritar ett ord ur Bibeln (t.ex. SPARV). Teckningen sparas drag för drag med tid.
-- Andra spelar upp den senare, ser strecken växa fram och stavar ordet med bokstavsbrickor.
-- Fel gissning = +3 s. Teckningar från admin/testare godkänns direkt, andras granskas av admin.
create table if not exists sketches (
  id bigint generated always as identity primary key,
  author uuid not null references profiles(id) on delete cascade,
  word text not null,
  prompt int,
  data jsonb not null,                       -- {s:[{c,w,p:[[x,y,t],...]}, ...]}  t = ms från start
  dur_ms int not null default 0,
  status text not null default 'pending',    -- pending | ok | no
  reports int not null default 0,
  created_at timestamptz not null default now(),
  approved_at timestamptz
);
create table if not exists sketch_plays (
  sketch_id bigint not null references sketches(id) on delete cascade,
  profile_id uuid not null references profiles(id) on delete cascade,
  ms int not null,
  wrong int not null default 0,
  solved boolean not null,
  day date not null default (now() at time zone 'Europe/Stockholm')::date,
  created_at timestamptz not null default now(),
  primary key (sketch_id, profile_id)
);
create index if not exists sketches_ok on sketches(status, approved_at, id);
create index if not exists sketch_plays_me on sketch_plays(profile_id, day);
alter table sketches enable row level security; alter table sketch_plays enable row level security;
revoke all on sketches, sketch_plays from anon, authenticated;

create or replace function sketch_json(s sketches, v_me uuid) returns json language sql stable security definer set search_path = public as $$
  select json_build_object('id', s.id, 'word', s.word, 'prompt', s.prompt, 'data', s.data, 'dur', s.dur_ms,
    'author', s.author, 'author_name', (select name from profiles where id = s.author), 'status', s.status,
    'n', (select count(*) from sketch_plays where sketch_id = s.id),
    'ok', (select count(*) from sketch_plays where sketch_id = s.id and solved),
    'mine', (select json_build_object('ms', ms, 'wrong', wrong, 'solved', solved) from sketch_plays where sketch_id = s.id and profile_id = v_me));
$$;
revoke execute on function sketch_json(sketches, uuid) from public, anon, authenticated;

-- spara en ny teckning
create or replace function sketch_save(p_code text, p_word text, p_prompt int, p_data jsonb, p_dur int)
returns json language plpgsql security definer set search_path = public as $$
declare v_me uuid := duel_me(p_code); tester boolean; n int; v_id bigint; v_st text;
begin
  if p_word is null or length(btrim(p_word)) not between 2 and 14 then raise exception 'Ogiltigt ord'; end if;
  if jsonb_typeof(p_data->'s') <> 'array' or jsonb_array_length(p_data->'s') = 0 then raise exception 'Teckningen är tom'; end if;
  if pg_column_size(p_data) > 300000 then raise exception 'Teckningen är för stor'; end if;
  select count(*) into n from sketches where author = v_me and created_at > now() - interval '1 day';
  if n >= 20 then raise exception 'Max 20 teckningar per dygn'; end if;
  select coalesce(is_admin, false) or coalesce(is_tester, false) into tester from profiles where id = v_me;
  v_st := case when tester then 'ok' else 'pending' end;
  insert into sketches(author, word, prompt, data, dur_ms, status, approved_at)
    values (v_me, upper(btrim(p_word)), p_prompt, p_data, greatest(0, least(coalesce(p_dur, 0), 600000)), v_st, case when tester then now() end)
    returning id into v_id;
  return json_build_object('id', v_id, 'status', v_st);
end $$;

-- dagens skisser för mig: de jag spelat idag + fyll på med godkända som jag inte ritat eller spelat (äldst först), max 3
create or replace function sketch_today(p_code text) returns json language plpgsql security definer set search_path = public as $$
declare v_me uuid := duel_me(p_code); d date := (now() at time zone 'Europe/Stockholm')::date; ids bigint[]; more bigint[];
begin
  select coalesce(array_agg(sketch_id order by created_at), '{}') into ids from sketch_plays where profile_id = v_me and day = d;
  ids := ids[1:3];
  if coalesce(array_length(ids, 1), 0) < 3 then
    select coalesce(array_agg(id), '{}') into more from (
      select s.id from sketches s where s.status = 'ok' and s.author <> v_me
        and not exists (select 1 from sketch_plays p where p.sketch_id = s.id and p.profile_id = v_me)
      order by s.approved_at, s.id limit 3 - coalesce(array_length(ids, 1), 0)) x;
    ids := ids || more;
  end if;
  return (select coalesce(json_agg(sketch_json(s, v_me) order by array_position(ids, s.id)), '[]') from sketches s where s.id = any(ids));
end $$;

-- spara mitt resultat (en gång per teckning)
create or replace function sketch_submit(p_code text, p_id bigint, p_ms int, p_wrong int, p_solved boolean)
returns json language plpgsql security definer set search_path = public as $$
declare v_me uuid := duel_me(p_code); s sketches;
begin
  select * into s from sketches where id = p_id;
  if s.id is null then raise exception 'Teckningen finns inte'; end if;
  insert into sketch_plays(sketch_id, profile_id, ms, wrong, solved)
    values (p_id, v_me, greatest(0, least(p_ms, 600000)), greatest(0, least(p_wrong, 99)), p_solved)
    on conflict do nothing;
  return sketch_json(s, v_me);
end $$;

-- anmäl en teckning → döljs tills admin tittat (admin: tas bort direkt)
create or replace function sketch_report(p_code text, p_id bigint) returns text language plpgsql security definer set search_path = public as $$
declare v_me uuid := duel_me(p_code); adm boolean;
begin
  select coalesce(is_admin, false) into adm from profiles where id = v_me;
  update sketches set reports = reports + 1, status = case when adm then 'no' else 'pending' end where id = p_id;
  return 'ok';
end $$;

-- mina egna teckningar
create or replace function sketch_mine(p_code text) returns json language plpgsql security definer set search_path = public as $$
declare v_me uuid := duel_me(p_code);
begin
  return (select coalesce(json_agg(json_build_object('id', s.id, 'word', s.word, 'status', s.status, 'at', s.created_at,
      'n', (select count(*) from sketch_plays where sketch_id = s.id),
      'ok', (select count(*) from sketch_plays where sketch_id = s.id and solved)) order by s.id desc), '[]')
    from (select * from sketches where author = v_me and status <> 'no' order by id desc limit 30) s);
end $$;

-- admin: att granska
create or replace function sketch_review_list(p_code text) returns json language plpgsql security definer set search_path = public as $$
declare v_me uuid := vj_admin_id(p_code);
begin
  return (select coalesce(json_agg(sketch_json(s, v_me) order by s.id), '[]') from (select * from sketches where status = 'pending' order by id limit 20) s);
end $$;
create or replace function sketch_review(p_code text, p_id bigint, p_ok boolean) returns text language plpgsql security definer set search_path = public as $$
declare v_me uuid := vj_admin_id(p_code);
begin
  update sketches set status = case when p_ok then 'ok' else 'no' end, approved_at = case when p_ok then coalesce(approved_at, now()) end where id = p_id;
  return 'ok';
end $$;

grant execute on function sketch_save(text,text,int,jsonb,int), sketch_today(text), sketch_submit(text,bigint,int,int,boolean),
  sketch_report(text,bigint), sketch_mine(text), sketch_review_list(text), sketch_review(text,bigint,boolean) to anon, authenticated;
