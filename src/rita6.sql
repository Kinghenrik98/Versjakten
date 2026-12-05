-- ===== Versjakten: Rita & gissa live, "Gissa bok" – ledtråd vid fel gissning =====
-- draw_guess svarar nu också med 'dir': 'later' = rätt bok ligger senare i Bibeln, 'earlier' = tidigare
-- (null om rätt böcker ligger på båda sidor, t.ex. evangelierna). Appen tonar ner böckerna som inte kan vara rätt.
create or replace function draw_guess(p_code text, p_room text, p_book int) returns json
language plpgsql security definer set search_path = public as $$
declare v_me uuid := duel_me(p_code); r draw_rooms; ok boolean; n int; pts int := 0; others int; right_n int; v_dir text;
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
  else
    v_dir := case when p_book < all(r.books) then 'later' when p_book > all(r.books) then 'earlier' end;
  end if;
  insert into draw_guesses(room_id, round, profile_id, book, correct, points) values (r.id, r.round, v_me, p_book, ok, pts);
  -- alla har gissat rätt → visa svaret direkt
  select count(*) into others from draw_players where room_id = r.id and profile_id <> r.drawer and last_seen > now() - interval '45 seconds';
  select count(distinct profile_id) into right_n from draw_guesses where room_id = r.id and round = r.round and correct;
  if right_n >= others then update draw_rooms set phase = 'reveal', phase_ends = now() + interval '6 seconds' where id = r.id; end if;
  return json_build_object('ok', ok, 'points', pts, 'dir', v_dir);
end $$;
