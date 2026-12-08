-- duell5.sql (2026-12-08): länken skickas direkt när duellen skapas, innan utmanaren spelat.
-- Öppnar flera samma länk får de egna kopior (duel_clone) – då utan utmanarens resultat.
-- När utmanaren sen spelar klart fylls resultatet i på alla kopior av samma utmaning också.
create or replace function duel_submit(p_code text, p_duel text, p_res jsonb, p_score int)
returns json language plpgsql security definer set search_path = public as $$
declare v_me uuid := duel_me(p_code); d duels; c boolean;
begin
  select * into d from duels where code = upper(btrim(p_duel)) for update;
  if d.id is null then raise exception 'Duellen finns inte'; end if;
  if d.kind = 'live' then raise exception 'Fel duelltyp'; end if;
  if d.status not in ('waiting') then return get_duel(p_code, p_duel); end if;
  c := (v_me = d.challenger);
  if not c and v_me is distinct from d.opponent then raise exception 'Duellen är inte din'; end if;
  if length(p_res::text) > 4000 then raise exception 'Ogiltigt'; end if;
  if c then
    if d.c_done then return get_duel(p_code, p_duel); end if;
    update duels set c_res = p_res, c_score = p_score, c_done = true where id = d.id;
    -- samma utmaning (kopior via länken eller "utmana fler") som utmanaren inte spelat än
    update duels set c_res = p_res, c_score = p_score, c_done = true
      where id <> d.id and challenger = d.challenger and kind = d.kind and verse = d.verse
        and status = 'waiting' and not coalesce(c_done, false) and created_at > now() - interval '8 days';
    update duels x set status = 'done', ended_at = now(),
      winner = case when x.c_score > x.o_score then x.challenger when x.o_score > x.c_score then x.opponent else null end
      where x.id <> d.id and x.challenger = d.challenger and x.kind = d.kind and x.verse = d.verse
        and x.status = 'waiting' and x.c_done and x.o_done;
  else
    if d.o_done then return get_duel(p_code, p_duel); end if;
    update duels set o_res = p_res, o_score = p_score, o_done = true where id = d.id;
  end if;
  select * into d from duels where id = d.id;
  if d.c_done and d.o_done then
    update duels set status = 'done', ended_at = now(),
      winner = case when d.c_score > d.o_score then d.challenger when d.o_score > d.c_score then d.opponent else null end
      where id = d.id;
  end if;
  return get_duel(p_code, p_duel);
end $$;
