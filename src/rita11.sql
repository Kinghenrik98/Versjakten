-- Rita & gissa live: svårighet (svår = 2x poäng, medel = 1,5x) + förslag visas inte för två i samma rum
alter table draw_rooms add column if not exists lvl smallint, add column if not exists lvl_round int,
  add column if not exists shown int[] not null default '{}';

create or replace function draw_pts(r draw_rooms, OUT pts int, OUT secs int, OUT is_first boolean)
language plpgsql set search_path = public as $$
declare left_s numeric; m numeric := case when r.lvl_round = r.round then case r.lvl when 3 then 2 when 2 then 1.5 else 1 end else 1 end;
begin
  left_s := greatest(0, least(80, extract(epoch from (coalesce(r.phase_ends, now()) - now()))));
  secs := round(80 - left_s);
  pts := 10 + round(90 * left_s / 80);
  is_first := not exists (select 1 from draw_guesses where room_id = r.id and round = r.round and correct);
  if is_first then pts := pts + 20; end if;
  pts := round(pts * m);
  if m > 1 then update draw_players set score = score + round(25 * (m - 1)) where room_id = r.id and profile_id = r.drawer; end if;
end $$;

create or replace function draw_pick(p_code text, p_room text, p_prompt int, p_books int[], p_lvl int) returns text
language plpgsql security definer set search_path = public as $$
begin
  perform draw_pick(p_code, p_room, p_prompt, p_books);
  update draw_rooms set lvl = least(3, greatest(1, p_lvl)), lvl_round = round where code = upper(btrim(p_room));
  return 'ok';
end $$;

create or replace function draw_pick_word(p_code text, p_room text, p_prompt int, p_book int, p_word text, p_lvl int) returns text
language plpgsql security definer set search_path = public as $$
begin
  perform draw_pick_word(p_code, p_room, p_prompt, p_book, p_word);
  update draw_rooms set lvl = least(3, greatest(1, p_lvl)), lvl_round = round where code = upper(btrim(p_room));
  return 'ok';
end $$;

create or replace function draw_offer(p_code text, p_room text, p_ids int[]) returns int[]
language plpgsql security definer set search_path = public as $$
declare v_me uuid := duel_me(p_code); r draw_rooms; a int[];
begin
  select * into r from draw_rooms where code = upper(btrim(p_room)) for update;
  if r.id is null or r.drawer is distinct from v_me then return null; end if;
  if coalesce(array_length(p_ids, 1), 0) between 1 and 12 then
    a := r.shown || p_ids;
    update draw_rooms set shown = a[greatest(1, array_length(a, 1) - 299):] where id = r.id;
    return a;
  end if;
  return r.shown;
end $$;

grant execute on function draw_pick(text,text,int,int[],int), draw_pick_word(text,text,int,int,text,int),
  draw_offer(text,text,int[]) to anon, authenticated;
