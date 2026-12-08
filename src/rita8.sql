-- Rita & gissa: spela igen i samma rum (ingen ny länk). Värden nollställer rummet till lobbyn när spelet är slut.
create or replace function draw_restart(p_code text, p_room text) returns text
language plpgsql security definer set search_path = public as $$
declare v_me uuid := duel_me(p_code); r draw_rooms;
begin
  select * into r from draw_rooms where code = upper(btrim(p_room)) for update;
  if r.id is null then raise exception 'Rummet finns inte'; end if;
  if r.host <> v_me then raise exception 'Bara den som skapade rummet kan starta igen'; end if;
  if r.status = 'lobby' then return 'ok'; end if;
  delete from draw_strokes where room_id = r.id;
  delete from draw_guesses where room_id = r.id;
  update draw_players set score = 0, drew = false, drew_n = 0 where room_id = r.id;
  update draw_rooms set status = 'lobby', phase = 'choose', round = 0, rounds = 0, drawer = null, prompt = null,
    books = null, word = null, phase_ends = null where id = r.id;
  return 'ok';
end $$;
grant execute on function draw_restart(text,text) to anon, authenticated;
