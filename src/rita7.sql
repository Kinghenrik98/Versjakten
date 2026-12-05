-- ===== Versjakten: Rita & gissa live – värden väljer hur många varv (alla ritar 1, 2 eller 3 gånger) =====
alter table draw_rooms add column if not exists laps int not null default 1;
alter table draw_players add column if not exists drew_n int not null default 0;

-- värden väljer antal varv i lobbyn
create or replace function draw_set_laps(p_code text, p_room text, p_laps int) returns text
language plpgsql security definer set search_path = public as $$
declare v_me uuid := duel_me(p_code); r draw_rooms;
begin
  select * into r from draw_rooms where code = upper(btrim(p_room)) for update;
  if r.id is null or r.host <> v_me then raise exception 'Bara den som skapat rummet kan ändra'; end if;
  if r.status <> 'lobby' then raise exception 'Spelet har redan startat'; end if;
  if p_laps not between 1 and 3 then raise exception 'Välj 1–3 varv'; end if;
  update draw_rooms set laps = p_laps where id = r.id;
  return 'ok';
end $$;

-- nästa tecknare: den som ritat minst gånger (i turordning), tills alla ritat 'laps' gånger
create or replace function draw_next(p_room bigint) returns void language plpgsql security definer set search_path = public as $$
declare r draw_rooms; nxt uuid;
begin
  select * into r from draw_rooms where id = p_room;
  select profile_id into nxt from draw_players where room_id = p_room and drew_n < coalesce(r.laps, 1) and last_seen > now() - interval '45 seconds'
    order by drew_n, joined_at limit 1;
  if nxt is null then
    update draw_rooms set status = 'done', phase = 'reveal', drawer = null, phase_ends = null where id = p_room; return;
  end if;
  update draw_players set drew = true, drew_n = drew_n + 1 where room_id = p_room and profile_id = nxt;
  update draw_rooms set round = r.round + 1, drawer = nxt, phase = 'choose', prompt = null, books = null,
    phase_ends = now() + interval '25 seconds' where id = p_room;
end $$;
revoke execute on function draw_next(bigint) from anon, authenticated, public;

-- start: antal rundor = spelare × varv
create or replace function draw_start(p_code text, p_room text) returns text language plpgsql security definer set search_path = public as $$
declare v_me uuid := duel_me(p_code); r draw_rooms; n int; tester boolean;
begin
  select * into r from draw_rooms where code = upper(btrim(p_room)) for update;
  if r.id is null then raise exception 'Rummet finns inte'; end if;
  if r.host <> v_me then raise exception 'Bara den som skapade rummet kan starta'; end if;
  if r.status <> 'lobby' then return 'ok'; end if;
  select coalesce(is_admin, false) or coalesce(is_tester, false) into tester from profiles where id = v_me;
  select count(*) into n from draw_players where room_id = r.id and last_seen > now() - interval '45 seconds';
  if n < 2 and not (tester and n >= 1) then raise exception 'Ni behöver vara minst två'; end if;
  update draw_rooms set status = 'play', rounds = n * coalesce(r.laps, 1) where id = r.id;
  perform draw_next(r.id);
  return 'ok';
end $$;

-- draw_state skickar nu med 'laps'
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
    'code', r.code, 'host', r.host, 'mode', coalesce(r.mode, 'bok'), 'laps', coalesce(r.laps, 1), 'status', r.status, 'phase', r.phase, 'round', r.round, 'rounds', r.rounds, 'drawer', r.drawer,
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

grant execute on function draw_set_laps(text,text,int), draw_start(text,text), draw_state(text,text,bigint) to anon, authenticated;
