-- Rita & gissa live: "Jag vill inte rita" – tecknaren hoppar över sin tur (i välj- eller ritfasen)
create or replace function draw_skip(p_code text, p_room text) returns text language plpgsql security definer set search_path = public as $$
declare v_me uuid := duel_me(p_code); r draw_rooms;
begin
  select * into r from draw_rooms where code = upper(btrim(p_room)) for update;
  if r.id is null or r.status <> 'play' or r.drawer is distinct from v_me or r.phase not in ('choose','draw') then return 'nej'; end if;
  delete from draw_strokes where room_id = r.id and round = r.round;
  perform draw_next(r.id);
  return 'ok';
end $$;
grant execute on function draw_skip(text,text) to anon, authenticated;
