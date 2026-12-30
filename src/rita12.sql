-- Rita & gissa live: värden väljer i lobbyn hur alla gissar – 🔤 brickor, ⌨️ skriva eller 📖 bok (2026-12-30)
-- mode är kvar som bok | ord (gamla appar förstår bara det); nya kolumnen gm = tiles | type säger hur man gissar i ord-läget.
alter table draw_rooms add column if not exists gm text not null default 'tiles';

-- draw_set_mode tar nu bok | tiles | type (och gamla 'ord' = ord-läget, gm rörs inte)
create or replace function draw_set_mode(p_code text, p_room text, p_mode text) returns text
language plpgsql security definer set search_path = public as $$
declare v_me uuid := duel_me(p_code); r draw_rooms;
begin
  select * into r from draw_rooms where code = upper(btrim(p_room)) for update;
  if r.id is null or r.host <> v_me then raise exception 'Bara den som skapat rummet kan byta läge'; end if;
  if r.status <> 'lobby' then raise exception 'Spelet har redan startat'; end if;
  if p_mode not in ('bok', 'ord', 'tiles', 'type') then raise exception 'Ogiltigt läge'; end if;
  update draw_rooms set mode = case when p_mode = 'bok' then 'bok' else 'ord' end,
    gm = case when p_mode in ('tiles', 'type') then p_mode else gm end where id = r.id;
  return 'ok';
end $$;

-- draw_state (samma som rita9.sql) skickar nu också 'gm'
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
    'code', r.code, 'host', r.host, 'mode', coalesce(r.mode, 'bok'), 'gm', coalesce(r.gm, 'tiles'), 'laps', coalesce(r.laps, 1), 'status', r.status, 'phase', r.phase, 'round', r.round, 'rounds', r.rounds, 'drawer', r.drawer,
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

grant execute on function draw_set_mode(text,text,text), draw_state(text,text,bigint) to anon, authenticated;
