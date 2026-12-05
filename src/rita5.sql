-- ===== Versjakten: Rita & gissa live, läget "Gissa bok" – avgränsad boklista =====
-- Gissarna får bara 8 böcker att välja mellan: rätt bok (alla godkända) + slumpade andra, samma för alla i rundan.
create or replace function draw_book_options(p_code text, p_room text) returns json
language plpgsql security definer set search_path = public as $$
declare v_me uuid := duel_me(p_code); r draw_rooms; opts int[]; b int;
begin
  select * into r from draw_rooms where code = upper(btrim(p_room));
  if r.id is null or r.books is null or r.phase = 'choose' then return null; end if;
  opts := r.books;
  perform setseed(((r.id * 1000 + r.round) % 100000) / 100000.0);
  while coalesce(array_length(opts, 1), 0) < greatest(8, array_length(r.books, 1) + 4) loop
    b := floor(random() * 66)::int;
    if not b = any(opts) then opts := opts || b; end if;
  end loop;
  return (select json_agg(x order by x) from unnest(opts) x);
end $$;
grant execute on function draw_book_options(text,text) to anon, authenticated;
