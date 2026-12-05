-- ===== Versjakten: Rita & gissa live – gissa ORDET med bokstavsbrickor (som skisserna) =====
-- Tecknaren väljer ett ord (prompt = 1000 + index i SKWORDS). Ordet sparas bara på servern; gissarna får blandade bokstäver.
alter table draw_rooms add column if not exists word text;

create or replace function draw_pick_word(p_code text, p_room text, p_prompt int, p_book int, p_word text) returns text
language plpgsql security definer set search_path = public as $$
declare v_me uuid := duel_me(p_code); r draw_rooms;
begin
  select * into r from draw_rooms where code = upper(btrim(p_room)) for update;
  if r.drawer is distinct from v_me or r.phase <> 'choose' then raise exception 'Inte din tur'; end if;
  if p_word is null or length(btrim(p_word)) not between 2 and 14 then raise exception 'Ogiltigt ord'; end if;
  update draw_rooms set prompt = p_prompt, books = array[p_book], word = upper(btrim(p_word)),
    phase = 'draw', phase_ends = now() + interval '80 seconds' where id = r.id;
  return 'ok';
end $$;

-- bokstäverna för aktuell runda: ordets bokstäver + utfyllnad, blandade (samma för alla i rundan)
create or replace function draw_letters(p_code text, p_room text) returns json
language plpgsql security definer set search_path = public as $$
declare v_me uuid := duel_me(p_code); r draw_rooms; L text[]; n int; fill text := 'AAEEIOURRSSTTLLNNKMDGBVHFPÅÄÖ';
begin
  select * into r from draw_rooms where code = upper(btrim(p_room));
  if r.id is null or r.word is null or coalesce(r.prompt, 0) < 1000 or r.phase = 'choose' then return null; end if;
  L := regexp_split_to_array(r.word, '');
  n := case when array_length(L, 1) <= 7 then 12 else least(16, array_length(L, 1) + 5) end;
  perform setseed(((r.id * 1000 + r.round) % 100000) / 100000.0);
  while array_length(L, 1) < n loop L := L || substr(fill, 1 + floor(random() * length(fill))::int, 1); end loop;
  return json_build_object('len', length(r.word), 'tiles', (select json_agg(x order by random()) from unnest(L) x));
end $$;

-- gissa ordet: rätt → samma poäng som förut (först 3, sen 2, sen 1; tecknaren +1)
create or replace function draw_guess_word(p_code text, p_room text, p_word text) returns json
language plpgsql security definer set search_path = public as $$
declare v_me uuid := duel_me(p_code); r draw_rooms; n int; pts int; others int; right_n int;
begin
  select * into r from draw_rooms where code = upper(btrim(p_room)) for update;
  if r.id is null or r.phase <> 'draw' or r.drawer = v_me or r.word is null then return json_build_object('ok', false, 'skip', true); end if;
  if exists (select 1 from draw_guesses where room_id = r.id and round = r.round and profile_id = v_me and correct) then
    return json_build_object('ok', true, 'already', true); end if;
  if upper(btrim(p_word)) = r.word then
    select count(*) into n from draw_guesses where room_id = r.id and round = r.round and correct;
    pts := greatest(1, 3 - n);
    update draw_players set score = score + pts where room_id = r.id and profile_id = v_me;
    update draw_players set score = score + 1 where room_id = r.id and profile_id = r.drawer;
    insert into draw_guesses(room_id, round, profile_id, book, correct, points) values (r.id, r.round, v_me, r.books[1], true, pts);
    select count(*) into others from draw_players where room_id = r.id and profile_id <> r.drawer and last_seen > now() - interval '45 seconds';
    select count(distinct profile_id) into right_n from draw_guesses where room_id = r.id and round = r.round and correct;
    if right_n >= others then update draw_rooms set phase = 'reveal', phase_ends = now() + interval '6 seconds' where id = r.id; end if;
    return json_build_object('ok', true, 'points', pts);
  end if;
  if (select count(*) from draw_guesses where room_id = r.id and round = r.round and profile_id = v_me) < 40 then
    insert into draw_guesses(room_id, round, profile_id, book, correct, points) values (r.id, r.round, v_me, -1, false, 0);
  end if;
  return json_build_object('ok', false);
end $$;

grant execute on function draw_pick_word(text,text,int,int,text), draw_letters(text,text), draw_guess_word(text,text,text) to anon, authenticated;
