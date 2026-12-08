-- Rita & gissa (2026-12-08):
-- 1) Alla skisser godkänns direkt (anmälan döljer fortfarande tills admin tittat).
-- 2) Live: poäng efter tid. Gissaren 10–100 p efter hur mycket av de 80 s som är kvar, +20 till den som är först,
--    tecknaren +25 per rätt gissning. Svaret innehåller 'secs' (hur lång tid det tog).
-- 3) draw_state skickar inte längre vilken bok andra gissade (bara att de gissade fel/rätt).

create or replace function sketch_save(p_code text, p_word text, p_prompt int, p_data jsonb, p_dur int)
returns json language plpgsql security definer set search_path = public as $$
declare v_me uuid := duel_me(p_code); n int; v_id bigint;
begin
  if p_word is null or length(btrim(p_word)) not between 2 and 14 then raise exception 'Ogiltigt ord'; end if;
  if jsonb_typeof(p_data->'s') <> 'array' or jsonb_array_length(p_data->'s') = 0 then raise exception 'Teckningen är tom'; end if;
  if pg_column_size(p_data) > 300000 then raise exception 'Teckningen är för stor'; end if;
  select count(*) into n from sketches where author = v_me and created_at > now() - interval '1 day';
  if n >= 20 then raise exception 'Max 20 teckningar per dygn'; end if;
  insert into sketches(author, word, prompt, data, dur_ms, status, approved_at)
    values (v_me, upper(btrim(p_word)), p_prompt, p_data, greatest(0, least(coalesce(p_dur, 0), 600000)), 'ok', now())
    returning id into v_id;
  return json_build_object('id', v_id, 'status', 'ok');
end $$;

-- gamla som väntar på granskning släpps också
update sketches set status = 'ok', approved_at = now() where status = 'pending';

-- poäng för en rätt gissning just nu (ritfasen är 80 s)
create or replace function draw_pts(r draw_rooms, OUT pts int, OUT secs int, OUT is_first boolean)
language plpgsql set search_path = public as $$
declare left_s numeric;
begin
  left_s := greatest(0, least(80, extract(epoch from (coalesce(r.phase_ends, now()) - now()))));
  secs := round(80 - left_s);
  pts := 10 + round(90 * left_s / 80);
  is_first := not exists (select 1 from draw_guesses where room_id = r.id and round = r.round and correct);
  if is_first then pts := pts + 20; end if;
end $$;

create or replace function draw_guess(p_code text, p_room text, p_book int) returns json
language plpgsql security definer set search_path = public as $$
declare v_me uuid := duel_me(p_code); r draw_rooms; ok boolean; pts int := 0; secs int; fst boolean := false; others int; right_n int; v_dir text;
begin
  select * into r from draw_rooms where code = upper(btrim(p_room)) for update;
  if r.id is null or r.phase <> 'draw' or r.drawer = v_me then return json_build_object('ok', false, 'skip', true); end if;
  if exists (select 1 from draw_guesses where room_id = r.id and round = r.round and profile_id = v_me and correct) then
    return json_build_object('ok', true, 'already', true); end if;
  if (select count(*) from draw_guesses where room_id = r.id and round = r.round and profile_id = v_me) >= 12 then
    raise exception 'Inga fler gissningar den här rundan'; end if;
  ok := p_book = any(r.books);
  if ok then
    select x.pts, x.secs, x.is_first into pts, secs, fst from draw_pts(r) x;
    update draw_players set score = score + pts where room_id = r.id and profile_id = v_me;
    update draw_players set score = score + 25 where room_id = r.id and profile_id = r.drawer;
  else
    v_dir := case when p_book < all(r.books) then 'later' when p_book > all(r.books) then 'earlier' end;
  end if;
  insert into draw_guesses(room_id, round, profile_id, book, correct, points) values (r.id, r.round, v_me, p_book, ok, pts);
  select count(*) into others from draw_players where room_id = r.id and profile_id <> r.drawer and last_seen > now() - interval '45 seconds';
  select count(distinct profile_id) into right_n from draw_guesses where room_id = r.id and round = r.round and correct;
  if right_n >= others then update draw_rooms set phase = 'reveal', phase_ends = now() + interval '6 seconds' where id = r.id; end if;
  return json_build_object('ok', ok, 'points', pts, 'secs', secs, 'first', fst, 'dir', v_dir);
end $$;

create or replace function draw_guess_word(p_code text, p_room text, p_word text) returns json
language plpgsql security definer set search_path = public as $$
declare v_me uuid := duel_me(p_code); r draw_rooms; pts int; secs int; fst boolean; others int; right_n int;
begin
  select * into r from draw_rooms where code = upper(btrim(p_room)) for update;
  if r.id is null or r.phase <> 'draw' or r.drawer = v_me or r.word is null then return json_build_object('ok', false, 'skip', true); end if;
  if exists (select 1 from draw_guesses where room_id = r.id and round = r.round and profile_id = v_me and correct) then
    return json_build_object('ok', true, 'already', true); end if;
  if upper(btrim(p_word)) = r.word then
    select x.pts, x.secs, x.is_first into pts, secs, fst from draw_pts(r) x;
    update draw_players set score = score + pts where room_id = r.id and profile_id = v_me;
    update draw_players set score = score + 25 where room_id = r.id and profile_id = r.drawer;
    insert into draw_guesses(room_id, round, profile_id, book, correct, points) values (r.id, r.round, v_me, r.books[1], true, pts);
    select count(*) into others from draw_players where room_id = r.id and profile_id <> r.drawer and last_seen > now() - interval '45 seconds';
    select count(distinct profile_id) into right_n from draw_guesses where room_id = r.id and round = r.round and correct;
    if right_n >= others then update draw_rooms set phase = 'reveal', phase_ends = now() + interval '6 seconds' where id = r.id; end if;
    return json_build_object('ok', true, 'points', pts, 'secs', secs, 'first', fst);
  end if;
  if (select count(*) from draw_guesses where room_id = r.id and round = r.round and profile_id = v_me) < 40 then
    insert into draw_guesses(room_id, round, profile_id, book, correct, points) values (r.id, r.round, v_me, -1, false, 0);
  end if;
  return json_build_object('ok', false);
end $$;

create or replace function draw_state(p_code text, p_room text, p_since bigint default 0) returns json
language plpgsql security definer set search_path = public as $$
declare v_me uuid := duel_me(p_code); r draw_rooms; me_drawer boolean; open_ans boolean;
begin
  select * into r from draw_rooms where code = upper(btrim(p_room));
  if r.id is null then raise exception 'Rummet finns inte'; end if;
  update draw_players set last_seen = now() where room_id = r.id and profile_id = v_me;
  if not found then raise exception 'Du är inte med i rummet'; end if;
  perform draw_tick(r.id);
  select * into r from draw_rooms where id = r.id;
  me_drawer := r.drawer = v_me;
  open_ans := me_drawer or r.phase = 'reveal' or r.status = 'done';
  return json_build_object(
    'code', r.code, 'host', r.host, 'mode', coalesce(r.mode, 'bok'), 'laps', coalesce(r.laps, 1), 'status', r.status, 'phase', r.phase, 'round', r.round, 'rounds', r.rounds, 'drawer', r.drawer,
    'prompt', case when open_ans then r.prompt end,
    'books', case when open_ans then r.books end,
    'ms_left', case when r.phase_ends is null then null else round(extract(epoch from (r.phase_ends - now())) * 1000) end,
    'players', (select coalesce(json_agg(json_build_object('id', p.profile_id, 'score', p.score, 'drew', p.drew,
        'online', p.last_seen > now() - interval '45 seconds',
        'guessed', exists (select 1 from draw_guesses g where g.room_id = r.id and g.round = r.round and g.profile_id = p.profile_id and g.correct))
        order by p.joined_at), '[]'::json) from draw_players p where p.room_id = r.id),
    'strokes', (select coalesce(json_agg(json_build_object('id', s.id, 'd', s.data) order by s.id), '[]'::json)
        from draw_strokes s where s.room_id = r.id and s.round = r.round and s.id > coalesce(p_since, 0)),
    'feed', (select coalesce(json_agg(json_build_object('id', g.id, 'p', g.profile_id, 'ok', g.correct, 'pts', g.points,
        'b', case when g.profile_id = v_me or open_ans then g.book end) order by g.id), '[]'::json)
        from (select * from draw_guesses where room_id = r.id and round = r.round order by id desc limit 30) g)
  );
end $$;

grant execute on function sketch_save(text,text,int,jsonb,int), draw_guess(text,text,int), draw_guess_word(text,text,text),
  draw_state(text,text,bigint) to anon, authenticated;
