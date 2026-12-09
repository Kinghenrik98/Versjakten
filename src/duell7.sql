-- ===== Versjakten: ⚡ Live – bäst av 3/5 (duell7.sql, 2026-12-09) =====
-- Antalet verser ligger i duels.verse: negativt tal -(q·32 + n) → n verser (klienten räknar ut vilka).
-- Vanliga live-dueller (verse >= 0) fungerar precis som förut.
-- Först rätt tar versen; missar båda tar den med flest poäng (lika = ingen). Först till n/2+1 vinner,
-- efter n verser vinner den som tagit flest (lika = oavgjort). Ny vers startar 6 s efter förra.
alter table duels add column if not exists round int not null default 1;
alter table duels add column if not exists c_wins int not null default 0;
alter table duels add column if not exists o_wins int not null default 0;

create or replace function get_duel(p_code text, p_duel text)
returns json language plpgsql security definer set search_path = public as $$
declare v_me uuid := duel_me(p_code); d duels; c boolean; seen boolean;
begin
  select * into d from duels where code = upper(btrim(p_duel));
  if d.id is null then raise exception 'Duellen finns inte'; end if;
  if v_me <> d.challenger and v_me is distinct from d.opponent and d.opponent is not null then raise exception 'Duellen är inte din'; end if;
  c := (v_me = d.challenger);
  seen := d.kind = 'live' or d.status = 'done' or (c and d.c_done) or (not c and d.o_done);
  return json_build_object('code', d.code, 'kind', d.kind, 'challenger', d.challenger, 'opponent', d.opponent, 'verse', d.verse, 'status', d.status,
    'c_guesses', d.c_guesses, 'o_guesses', case when seen or c then d.o_guesses else '[]'::jsonb end,
    'c_done', d.c_done, 'o_done', d.o_done, 'c_won', d.c_won, 'o_won', d.o_won,
    'c_points', d.c_points, 'o_points', d.o_points, 'winner', d.winner,
    'c_res', case when seen or c then d.c_res end, 'o_res', case when seen or not c then d.o_res end,
    'c_score', case when seen or c then d.c_score end, 'o_score', case when seen or not c then d.o_score end,
    'round', d.round, 'c_wins', d.c_wins, 'o_wins', d.o_wins,
    'created_at', d.created_at,
    'ms_to_start', case when d.started_at is null then null else round(extract(epoch from (d.started_at - now())) * 1000) end);
end $$;

drop function if exists duel_move(text, text, jsonb, boolean, boolean, int);
create or replace function duel_move(p_code text, p_duel text, p_guesses jsonb, p_done boolean, p_won boolean, p_points int, p_round int default null)
returns json language plpgsql security definer set search_path = public as $$
declare v_me uuid := duel_me(p_code); d duels; c boolean; n int; rw uuid; cw int; ow int;
begin
  select * into d from duels where code = upper(btrim(p_duel)) for update;
  if d.id is null then raise exception 'Duellen finns inte'; end if;
  if d.status <> 'live' then return get_duel(p_code, p_duel); end if;
  if p_round is not null and p_round <> d.round then return get_duel(p_code, p_duel); end if;  -- gammalt drag från förra versen
  if jsonb_array_length(p_guesses) > 5 or p_points < 0 or p_points > 80 then raise exception 'Ogiltigt'; end if;
  c := (v_me = d.challenger);
  if not c and v_me is distinct from d.opponent then raise exception 'Duellen är inte din'; end if;
  if c then update duels set c_guesses = p_guesses, c_done = p_done, c_won = p_won, c_points = p_points where id = d.id;
       else update duels set o_guesses = p_guesses, o_done = p_done, o_won = p_won, o_points = p_points where id = d.id; end if;
  select * into d from duels where id = d.id;
  n := case when d.verse < 0 then greatest(1, (-d.verse) % 32) else 1 end;
  if not p_won and not (d.c_done and d.o_done) then return get_duel(p_code, p_duel); end if;

  -- vem tog versen?
  if p_won then rw := v_me;
  else rw := case when d.c_points > d.o_points then d.challenger when d.o_points > d.c_points then d.opponent else null end; end if;

  if n <= 1 then
    update duels set winner = rw, status = 'done', ended_at = now() where id = d.id;
  else
    cw := d.c_wins + case when rw = d.challenger then 1 else 0 end;
    ow := d.o_wins + case when rw = d.opponent then 1 else 0 end;
    if cw >= n / 2 + 1 or ow >= n / 2 + 1 or d.round >= n then
      update duels set c_wins = cw, o_wins = ow, status = 'done', ended_at = now(),
        winner = case when cw > ow then d.challenger when ow > cw then d.opponent else null end
        where id = d.id;
    else
      update duels set c_wins = cw, o_wins = ow, round = d.round + 1,
        c_guesses = '[]', o_guesses = '[]', c_done = false, o_done = false, c_won = false, o_won = false,
        c_points = 0, o_points = 0, started_at = now() + interval '6 seconds'
        where id = d.id;
    end if;
  end if;
  return get_duel(p_code, p_duel);
end $$;

grant execute on function get_duel(text,text), duel_move(text,text,jsonb,boolean,boolean,int,int) to anon, authenticated;
