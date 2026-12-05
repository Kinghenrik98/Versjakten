-- ===== Versjakten BETA: Lekar (🎭 Bluffversen, 📜 Tidslinjen, 💬 Viskleken) =====
-- Ett gemensamt rumssystem för alla tre lekarna. Värden (host) styr spelet från sin telefon:
-- värdens app läser allas drag (lek_moves) och skriver nytt läge (data) + hemligt läge (secret, bara värden ser det).
-- Är värden borta i 30 s tar nästa spelare över (allt ligger i databasen, så spelet fortsätter).
create table if not exists lek_rooms (
  id bigint generated always as identity primary key,
  code text unique not null,
  game text not null check (game in ('bluff','tid','visk')),
  host uuid not null references profiles(id) on delete cascade,
  status text not null default 'lobby',          -- lobby | play | done
  rev int not null default 0,                     -- ökar vid varje lek_set (skyddar mot dubbla poäng)
  data jsonb not null default '{}'::jsonb,        -- läget alla ser
  secret jsonb not null default '{}'::jsonb,      -- bara värden får det
  created_at timestamptz not null default now()
);
create table if not exists lek_players (
  room_id bigint not null references lek_rooms(id) on delete cascade,
  profile_id uuid not null references profiles(id) on delete cascade,
  score int not null default 0,
  joined_at timestamptz not null default now(),
  last_seen timestamptz not null default now(),
  primary key (room_id, profile_id)
);
create table if not exists lek_moves (
  room_id bigint not null references lek_rooms(id) on delete cascade,
  step int not null,
  profile_id uuid not null references profiles(id) on delete cascade,
  data jsonb not null,
  created_at timestamptz not null default now(),
  primary key (room_id, step, profile_id)
);
alter table lek_rooms enable row level security; alter table lek_players enable row level security; alter table lek_moves enable row level security;
revoke all on lek_rooms, lek_players, lek_moves from anon, authenticated;

create or replace function lek_create(p_code text, p_game text) returns text language plpgsql security definer set search_path = public as $$
declare v_me uuid := duel_me(p_code); v_code text; v_id bigint;
begin
  if p_game not in ('bluff','tid','visk') then raise exception 'Okänd lek'; end if;
  if exists (select 1 from lek_rooms where host = v_me and created_at > now() - interval '3 seconds') then raise exception 'För snabbt'; end if;
  loop v_code := upper(substr(md5(random()::text), 1, 5)); exit when not exists (select 1 from lek_rooms where code = v_code); end loop;
  insert into lek_rooms(code, game, host) values (v_code, p_game, v_me) returning id into v_id;
  insert into lek_players(room_id, profile_id) values (v_id, v_me);
  return v_code;
end $$;

create or replace function lek_join(p_code text, p_room text) returns text language plpgsql security definer set search_path = public as $$
declare v_me uuid := duel_me(p_code); r lek_rooms;
begin
  select * into r from lek_rooms where code = upper(btrim(p_room));
  if r.id is null then raise exception 'Rummet finns inte'; end if;
  if r.created_at < now() - interval '6 hours' then raise exception 'Rummet har gått ut'; end if;
  if (select count(*) from lek_players where room_id = r.id) >= 16
     and not exists (select 1 from lek_players where room_id = r.id and profile_id = v_me) then raise exception 'Rummet är fullt'; end if;
  insert into lek_players(room_id, profile_id) values (r.id, v_me) on conflict (room_id, profile_id) do update set last_seen = now();
  return r.code;
end $$;

-- läget (pollas ~1 gång/s). Värden får även secret och allas drag i aktuellt steg; övriga bara sina egna.
create or replace function lek_state(p_code text, p_room text) returns json language plpgsql security definer set search_path = public as $$
declare v_me uuid := duel_me(p_code); r lek_rooms; nh uuid; v_step int;
begin
  select * into r from lek_rooms where code = upper(btrim(p_room));
  if r.id is null then raise exception 'Rummet finns inte'; end if;
  update lek_players set last_seen = now() where room_id = r.id and profile_id = v_me;
  if not found then raise exception 'Du är inte med i rummet'; end if;
  if not exists (select 1 from lek_players where room_id = r.id and profile_id = r.host and last_seen > now() - interval '30 seconds') then
    select profile_id into nh from lek_players where room_id = r.id and last_seen > now() - interval '30 seconds' order by joined_at limit 1;
    if nh is not null then update lek_rooms set host = nh where id = r.id; r.host := nh; end if;
  end if;
  v_step := coalesce((r.data->>'step')::int, -1);
  return json_build_object(
    'code', r.code, 'game', r.game, 'host', r.host, 'status', r.status, 'rev', r.rev, 'data', r.data,
    'secret', case when r.host = v_me then r.secret end,
    'now', (extract(epoch from clock_timestamp()) * 1000)::bigint,
    'players', (select coalesce(json_agg(json_build_object('id', profile_id, 'score', score,
                  'online', last_seen > now() - interval '45 seconds') order by joined_at), '[]'::json)
                from lek_players where room_id = r.id),
    'done', (select coalesce(json_agg(profile_id), '[]'::json) from lek_moves where room_id = r.id and step = v_step),
    'moves', (select coalesce(json_agg(json_build_object('p', profile_id, 'd', data)), '[]'::json) from lek_moves
              where room_id = r.id and step = v_step and (r.host = v_me or profile_id = v_me)));
end $$;

-- värden skriver nytt läge. p_rev måste vara aktuell version (annars false – någon annan hann före).
-- p_add = {"<profil-id>": poäng} läggs till. p_reset = ny omgång i samma rum (nollar poäng och drag).
create or replace function lek_set(p_code text, p_room text, p_rev int, p_status text, p_data jsonb, p_secret jsonb,
  p_add jsonb default '{}'::jsonb, p_reset boolean default false) returns boolean
language plpgsql security definer set search_path = public as $$
declare v_me uuid := duel_me(p_code); r lek_rooms; k text; v text;
begin
  select * into r from lek_rooms where code = upper(btrim(p_room)) for update;
  if r.id is null then raise exception 'Rummet finns inte'; end if;
  if r.host <> v_me then raise exception 'Bara värden kan styra spelet'; end if;
  if r.rev <> p_rev then return false; end if;
  if p_status not in ('lobby','play','done') then raise exception 'Ogiltigt'; end if;
  if length(p_data::text) > 200000 or length(p_secret::text) > 200000 then raise exception 'För stort'; end if;
  if p_reset then
    update lek_players set score = 0 where room_id = r.id;
    delete from lek_moves where room_id = r.id;
  end if;
  for k, v in select * from jsonb_each_text(coalesce(p_add, '{}'::jsonb)) loop
    update lek_players set score = score + least(greatest(v::int, -100), 100) where room_id = r.id and profile_id = k::uuid;
  end loop;
  update lek_rooms set status = p_status, data = p_data, secret = p_secret, rev = r.rev + 1 where id = r.id;
  return true;
end $$;

-- ett drag (text, röst, placering …) i aktuellt steg. Man kan ändra sig tills steget är slut.
create or replace function lek_move(p_code text, p_room text, p_step int, p_data jsonb) returns text
language plpgsql security definer set search_path = public as $$
declare v_me uuid := duel_me(p_code); r lek_rooms;
begin
  select * into r from lek_rooms where code = upper(btrim(p_room));
  if r.id is null then raise exception 'Rummet finns inte'; end if;
  if not exists (select 1 from lek_players where room_id = r.id and profile_id = v_me) then raise exception 'Du är inte med i rummet'; end if;
  if r.status <> 'play' or coalesce((r.data->>'step')::int, -1) <> p_step then raise exception 'För sent'; end if;
  if length(p_data::text) > 2000 then raise exception 'För långt'; end if;
  insert into lek_moves(room_id, step, profile_id, data) values (r.id, p_step, v_me, p_data)
    on conflict (room_id, step, profile_id) do update set data = excluded.data, created_at = now();
  return 'ok';
end $$;

grant execute on function lek_create(text,text), lek_join(text,text), lek_state(text,text),
  lek_set(text,text,int,text,jsonb,jsonb,jsonb,boolean), lek_move(text,text,int,jsonb) to anon, authenticated;
