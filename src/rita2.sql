-- ===== Versjakten BETA: Rita & gissa – testa ensam (admin/testare) + "Klar"-knapp för tecknaren =====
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
  update draw_rooms set status = 'play', rounds = n where id = r.id;
  perform draw_next(r.id);
  return 'ok';
end $$;

-- tecknaren är klar → visa svaret direkt
create or replace function draw_finish(p_code text, p_room text) returns text language plpgsql security definer set search_path = public as $$
declare v_me uuid := duel_me(p_code); r draw_rooms;
begin
  select * into r from draw_rooms where code = upper(btrim(p_room)) for update;
  if r.drawer is distinct from v_me or r.phase <> 'draw' then return 'nej'; end if;
  update draw_rooms set phase = 'reveal', phase_ends = now() + interval '6 seconds' where id = r.id;
  return 'ok';
end $$;
grant execute on function draw_start(text,text), draw_finish(text,text) to anon, authenticated;
