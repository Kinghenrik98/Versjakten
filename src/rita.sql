-- ===== Versjakten BETA: Rita & gissa (live) =====
-- En ritar något ur Bibeln (t.ex. en orm → 1 Mosebok), de andra ser teckningen växa fram och gissar boken.
-- Alla turas om att rita en gång. Allt går via RPC; klienterna pollar draw_state ~1 gång/s.
create table if not exists draw_rooms (
  id bigint generated always as identity primary key,
  code text unique not null,
  host uuid not null references profiles(id) on delete cascade,
  status text not null default 'lobby',          -- lobby | play | done
  phase text not null default 'choose',          -- choose | draw | reveal
  round int not null default 0,
  rounds int not null default 0,
  drawer uuid,
  prompt int,
  books int[],                                    -- godkända svar (bokindex) för aktuell teckning – bara servern ser dem
  phase_ends timestamptz,
  created_at timestamptz not null default now()
);
create table if not exists draw_players (
  room_id bigint not null references draw_rooms(id) on delete cascade,
  profile_id uuid not null references profiles(id) on delete cascade,
  score int not null default 0,
  drew boolean not null default false,
  joined_at timestamptz not null default now(),
  last_seen timestamptz not null default now(),
  primary key (room_id, profile_id)
);
create table if not exists draw_strokes (
  id bigint generated always as identity primary key,
  room_id bigint not null references draw_rooms(id) on delete cascade,
  round int not null,
  data jsonb not null
);
create table if not exists draw_guesses (
  id bigint generated always as identity primary key,
  room_id bigint not null references draw_rooms(id) on delete cascade,
  round int not null,
  profile_id uuid not null references profiles(id) on delete cascade,
  book int not null,
  correct boolean not null,
  points int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists draw_strokes_room on draw_strokes(room_id, id);
create index if not exists draw_guesses_room on draw_guesses(room_id, round);
alter table draw_rooms enable row level security; alter table draw_players enable row level security;
alter table draw_strokes enable row level security; alter table draw_guesses enable row level security;
revoke all on draw_rooms, draw_players, draw_strokes, draw_guesses from anon, authenticated;

-- nästa tecknare (den som inte ritat än, i den ordning man gick med) eller slut
create or replace function draw_next(p_room bigint) returns void language plpgsql security definer set search_path = public as $$
declare r draw_rooms; nxt uuid;
begin
  select * into r from draw_rooms where id = p_room;
  select profile_id into nxt from draw_players where room_id = p_room and not drew and last_seen > now() - interval '45 seconds'
    order by joined_at limit 1;
  if nxt is null then
    update draw_rooms set status = 'done', phase = 'reveal', drawer = null, phase_ends = null where id = p_room; return;
  end if;
  update draw_players set drew = true where room_id = p_room and profile_id = nxt;
  update draw_rooms set round = r.round + 1, drawer = nxt, phase = 'choose', prompt = null, books = null,
    phase_ends = now() + interval '25 seconds' where id = p_room;
end $$;

-- flytta fram faser när tiden gått ut (körs av den som frågar efter läget)
create or replace function draw_tick(p_room bigint) returns void language plpgsql security definer set search_path = public as $$
declare r draw_rooms;
begin
  select * into r from draw_rooms where id = p_room for update;
  if r.status <> 'play' or r.phase_ends is null or r.phase_ends > now() then return; end if;
  if r.phase = 'draw' then update draw_rooms set phase = 'reveal', phase_ends = now() + interval '6 seconds' where id = p_room;
  else perform draw_next(p_room); end if;   -- choose (tecknaren valde inget) eller reveal → nästa
end $$;

create or replace function draw_create(p_code text) returns text language plpgsql security definer set search_path = public as $$
declare v_me uuid := duel_me(p_code); v_code text; v_id bigint;
begin
  if exists (select 1 from draw_rooms where host = v_me and created_at > now() - interval '3 seconds') then raise exception 'För snabbt'; end if;
  loop v_code := upper(substr(md5(random()::text), 1, 5)); exit when not exists (select 1 from draw_rooms where code = v_code); end loop;
  insert into draw_rooms(code, host) values (v_code, v_me) returning id into v_id;
  insert into draw_players(room_id, profile_id) values (v_id, v_me);
  return v_code;
end $$;

create or replace function draw_join(p_code text, p_room text) returns text language plpgsql security definer set search_path = public as $$
declare v_me uuid := duel_me(p_code); r draw_rooms;
begin
  select * into r from draw_rooms where code = upper(btrim(p_room));
  if r.id is null then raise exception 'Rummet finns inte'; end if;
  if r.status = 'done' then raise exception 'Spelet är redan slut'; end if;
  if r.created_at < now() - interval '6 hours' then raise exception 'Rummet har gått ut'; end if;
  insert into draw_players(room_id, profile_id) values (r.id, v_me)
    on conflict (room_id, profile_id) do update set last_seen = now();
  return r.code;
end $$;

create or replace function draw_start(p_code text, p_room text) returns text language plpgsql security definer set search_path = public as $$
declare v_me uuid := duel_me(p_code); r draw_rooms; n int;
begin
  select * into r from draw_rooms where code = upper(btrim(p_room)) for update;
  if r.id is null then raise exception 'Rummet finns inte'; end if;
  if r.host <> v_me then raise exception 'Bara den som skapade rummet kan starta'; end if;
  if r.status <> 'lobby' then return 'ok'; end if;
  select count(*) into n from draw_players where room_id = r.id and last_seen > now() - interval '45 seconds';
  if n < 2 then raise exception 'Ni behöver vara minst två'; end if;
  update draw_rooms set status = 'play', rounds = n where id = r.id;
  perform draw_next(r.id);
  return 'ok';
end $$;

-- tecknaren väljer vad hen ska rita (prompt-index i appen + godkända böcker)
create or replace function draw_pick(p_code text, p_room text, p_prompt int, p_books int[]) returns text
language plpgsql security definer set search_path = public as $$
declare v_me uuid := duel_me(p_code); r draw_rooms;
begin
  select * into r from draw_rooms where code = upper(btrim(p_room)) for update;
  if r.drawer is distinct from v_me or r.phase <> 'choose' then raise exception 'Inte din tur'; end if;
  if array_length(p_books, 1) is null or array_length(p_books, 1) > 8 then raise exception 'Ogiltigt'; end if;
  update draw_rooms set prompt = p_prompt, books = p_books, phase = 'draw', phase_ends = now() + interval '80 seconds' where id = r.id;
  return 'ok';
end $$;

create or replace function draw_stroke(p_code text, p_room text, p_data jsonb) returns text
language plpgsql security definer set search_path = public as $$
declare v_me uuid := duel_me(p_code); r draw_rooms;
begin
  select * into r from draw_rooms where code = upper(btrim(p_room));
  if r.drawer is distinct from v_me or r.phase <> 'draw' then return 'nej'; end if;
  if length(p_data::text) > 20000 then raise exception 'För stort'; end if;
  insert into draw_strokes(room_id, round, data) values (r.id, r.round, p_data);
  return 'ok';
end $$;

create or replace function draw_guess(p_code text, p_room text, p_book int) returns json
language plpgsql security definer set search_path = public as $$
declare v_me uuid := duel_me(p_code); r draw_rooms; ok boolean; n int; pts int := 0; others int; right_n int;
begin
  select * into r from draw_rooms where code = upper(btrim(p_room)) for update;
  if r.id is null or r.phase <> 'draw' or r.drawer = v_me then return json_build_object('ok', false, 'skip', true); end if;
  if exists (select 1 from draw_guesses where room_id = r.id and round = r.round and profile_id = v_me and correct) then
    return json_build_object('ok', true, 'already', true); end if;
  if (select count(*) from draw_guesses where room_id = r.id and round = r.round and profile_id = v_me) >= 12 then
    raise exception 'Inga fler gissningar den här rundan'; end if;
  ok := p_book = any(r.books);
  if ok then
    select count(*) into n from draw_guesses where room_id = r.id and round = r.round and correct;
    pts := greatest(1, 3 - n);
    update draw_players set score = score + pts where room_id = r.id and profile_id = v_me;
    update draw_players set score = score + 1 where room_id = r.id and profile_id = r.drawer;
  end if;
  insert into draw_guesses(room_id, round, profile_id, book, correct, points) values (r.id, r.round, v_me, p_book, ok, pts);
  -- alla har gissat rätt → visa svaret direkt
  select count(*) into others from draw_players where room_id = r.id and profile_id <> r.drawer and last_seen > now() - interval '45 seconds';
  select count(distinct profile_id) into right_n from draw_guesses where room_id = r.id and round = r.round and correct;
  if right_n >= others then update draw_rooms set phase = 'reveal', phase_ends = now() + interval '6 seconds' where id = r.id; end if;
  return json_build_object('ok', ok, 'points', pts);
end $$;

create or replace function draw_state(p_code text, p_room text, p_since bigint default 0) returns json
language plpgsql security definer set search_path = public as $$
declare v_me uuid := duel_me(p_code); r draw_rooms; me_drawer boolean;
begin
  select * into r from draw_rooms where code = upper(btrim(p_room));
  if r.id is null then raise exception 'Rummet finns inte'; end if;
  update draw_players set last_seen = now() where room_id = r.id and profile_id = v_me;
  if not found then raise exception 'Du är inte med i rummet'; end if;
  perform draw_tick(r.id);
  select * into r from draw_rooms where id = r.id;
  me_drawer := r.drawer = v_me;
  return json_build_object(
    'code', r.code, 'host', r.host, 'status', r.status, 'phase', r.phase, 'round', r.round, 'rounds', r.rounds, 'drawer', r.drawer,
    'prompt', case when me_drawer or r.phase = 'reveal' or r.status = 'done' then r.prompt end,
    'books', case when me_drawer or r.phase = 'reveal' or r.status = 'done' then r.books end,
    'ms_left', case when r.phase_ends is null then null else round(extract(epoch from (r.phase_ends - now())) * 1000) end,
    'players', (select coalesce(json_agg(json_build_object('id', p.profile_id, 'score', p.score, 'drew', p.drew,
        'online', p.last_seen > now() - interval '45 seconds',
        'guessed', exists (select 1 from draw_guesses g where g.room_id = r.id and g.round = r.round and g.profile_id = p.profile_id and g.correct))
        order by p.joined_at), '[]'::json) from draw_players p where p.room_id = r.id),
    'strokes', (select coalesce(json_agg(json_build_object('id', s.id, 'd', s.data) order by s.id), '[]'::json)
        from draw_strokes s where s.room_id = r.id and s.round = r.round and s.id > coalesce(p_since, 0)),
    'feed', (select coalesce(json_agg(json_build_object('id', g.id, 'p', g.profile_id, 'ok', g.correct, 'pts', g.points,
        'b', case when g.correct and not (me_drawer or r.phase = 'reveal' or g.profile_id = v_me) then null else g.book end) order by g.id), '[]'::json)
        from (select * from draw_guesses where room_id = r.id and round = r.round order by id desc limit 30) g)
  );
end $$;

grant execute on function draw_create(text), draw_join(text,text), draw_start(text,text), draw_pick(text,text,int,int[]),
  draw_stroke(text,text,jsonb), draw_guess(text,text,int), draw_state(text,text,bigint) to anon, authenticated;
revoke execute on function draw_next(bigint), draw_tick(bigint) from anon, authenticated, public;
