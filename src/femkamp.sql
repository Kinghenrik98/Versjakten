-- ===== Versjakten: 🏅 Femkampen + ställning och hårdare minus i 🕵️ Vem är jag? (2026-12-09) =====
-- Kör HELA filen i Supabase → SQL Editor INNAN sidan publiceras.
-- • duels.cfg: Femkampens lekar och frågor (även {v:4} = nya regler i Vem är jag?: −20 p per fel namn)
-- • duels.c_prog / o_prog: poäng per fråga medan man spelar → de andra ser ställningen efter varje person/lek
-- • duel_board: alla som kört samma utmaning (bara poäng, aldrig svaren)
-- • fem_sketch / sketch_get: en skiss till Rita & gissa i Femkampen
-- • duel_submit från duell5.sql ingår (utmanarens resultat fylls i på alla kopior av samma utmaning)

alter table duels add column if not exists cfg jsonb;
alter table duels add column if not exists c_prog jsonb not null default '[]';
alter table duels add column if not exists o_prog jsonb not null default '[]';

-- create_duel får p_cfg (gamla anrop utan p_cfg fungerar som förut)
drop function if exists create_duel(text,uuid,int,text);
create or replace function create_duel(p_code text, p_opponent uuid, p_verse int, p_kind text default 'live', p_cfg jsonb default null)
returns text language plpgsql security definer set search_path = public as $$
declare v_me uuid := duel_me(p_code); v_code text;
begin
  if p_opponent = v_me then raise exception 'Du kan inte utmana dig själv'; end if;
  if p_kind not in ('live','steg','fri','ord','karta','vem','tal','fem') then raise exception 'Okänd duelltyp'; end if;
  if p_cfg is not null and length(p_cfg::text) > 1000 then raise exception 'Ogiltigt'; end if;
  if exists (select 1 from duels where challenger = v_me and created_at > now() - interval '3 seconds') then raise exception 'För snabbt'; end if;
  if p_kind = 'live' then update duels set status = 'cancelled' where challenger = v_me and status = 'waiting' and kind = 'live'; end if;
  loop
    v_code := upper(substr(md5(random()::text), 1, 5));
    exit when not exists (select 1 from duels where code = v_code);
  end loop;
  insert into duels(code, challenger, opponent, verse, kind, cfg) values (v_code, v_me, p_opponent, p_verse, p_kind, p_cfg);
  return v_code;
end $$;
grant execute on function create_duel(text,uuid,int,text,jsonb) to anon, authenticated;

-- get_duel skickar också cfg (samma som duell7.sql + cfg; motståndarens resultat visas fortfarande först när man själv är klar)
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
    'round', d.round, 'c_wins', d.c_wins, 'o_wins', d.o_wins,   -- från duell7.sql
    'cfg', d.cfg, 'created_at', d.created_at,
    'ms_to_start', case when d.started_at is null then null else round(extract(epoch from (d.started_at - now())) * 1000) end);
end $$;

-- kopior (samma länk öppnad av flera / "utmana fler") tar med cfg och utmanarens poäng hittills
create or replace function duel_clone(p_src duels, p_opp uuid) returns text
language plpgsql security definer set search_path = public as $$
declare v_code text;
begin
  loop
    v_code := upper(substr(md5(random()::text), 1, 5));
    exit when not exists (select 1 from duels where code = v_code);
  end loop;
  insert into duels(code, challenger, opponent, verse, kind, status, c_res, c_score, c_done, c_guesses, cfg, c_prog)
    values (v_code, p_src.challenger, p_opp, p_src.verse, p_src.kind, 'waiting', p_src.c_res, p_src.c_score, p_src.c_done, p_src.c_guesses, p_src.cfg, p_src.c_prog);
  return v_code;
end $$;
revoke execute on function duel_clone(duels, uuid) from anon, authenticated, public;

-- (från duell5.sql) när utmanaren spelar klart fylls resultatet i på alla kopior av samma utmaning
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

-- poäng per fråga medan man spelar (bara siffror, t.ex. [80,-20,60])
create or replace function duel_progress(p_code text, p_duel text, p_pts jsonb)
returns text language plpgsql security definer set search_path = public as $$
declare v_me uuid := duel_me(p_code); d duels;
begin
  select * into d from duels where code = upper(btrim(p_duel));
  if d.id is null then raise exception 'Duellen finns inte'; end if;
  if jsonb_typeof(p_pts) <> 'array' or jsonb_array_length(p_pts) > 20 then raise exception 'Ogiltigt'; end if;
  if v_me = d.challenger then
    update duels set c_prog = p_pts where challenger = d.challenger and kind = d.kind and verse = d.verse and not c_done
      and created_at > now() - interval '8 days';
  elsif v_me = d.opponent then
    update duels set o_prog = p_pts where id = d.id and not o_done;
  else
    raise exception 'Duellen är inte din';
  end if;
  return 'ok';
end $$;

-- alla som kört samma utmaning: namn + poäng per fråga (klara: ur resultatet, annars hittills). Inga svar skickas.
create or replace function duel_board(p_code text, p_duel text)
returns json language plpgsql security definer set search_path = public as $$
declare v_me uuid := duel_me(p_code); d duels;
begin
  select * into d from duels where code = upper(btrim(p_duel));
  if d.id is null then raise exception 'Duellen finns inte'; end if;
  if v_me <> d.challenger and v_me is distinct from d.opponent then raise exception 'Duellen är inte din'; end if;
  if d.kind not in ('vem','fem') and not (case when v_me = d.challenger then d.c_done else d.o_done end) then return '[]'::json; end if;
  return coalesce((select json_agg(json_build_object('id', z.pid, 'name', (select name from profiles where id = z.pid),
      'pts', z.pts, 'done', z.done, 'score', z.score) order by z.done desc, z.score desc nulls last)
    from (select distinct on (y.pid) y.* from (
      select x.challenger as pid, x.c_done as done, case when x.c_done then x.c_score end as score,
        case when x.c_done then coalesce((select jsonb_agg(coalesce(e->'pts', '0'::jsonb)) from jsonb_array_elements(
          case when jsonb_typeof(x.c_res->'rs') = 'array' then x.c_res->'rs' else '[]'::jsonb end) e), '[]'::jsonb)
          else coalesce(x.c_prog, '[]'::jsonb) end as pts
      from duels x where x.challenger = d.challenger and x.kind = d.kind and x.verse = d.verse and x.status <> 'cancelled'
      union all
      select x.opponent, x.o_done, case when x.o_done then x.o_score end,
        case when x.o_done then coalesce((select jsonb_agg(coalesce(e->'pts', '0'::jsonb)) from jsonb_array_elements(
          case when jsonb_typeof(x.o_res->'rs') = 'array' then x.o_res->'rs' else '[]'::jsonb end) e), '[]'::jsonb)
          else coalesce(x.o_prog, '[]'::jsonb) end
      from duels x where x.challenger = d.challenger and x.kind = d.kind and x.verse = d.verse and x.status <> 'cancelled'
        and x.opponent is not null
    ) y order by y.pid, y.done desc, jsonb_array_length(y.pts) desc) z), '[]'::json);
end $$;

-- två slumpade godkända skisser av olika personer (inte mina) till Femkampen
create or replace function fem_sketch(p_code text) returns json
language plpgsql security definer set search_path = public as $$
declare v_me uuid := duel_me(p_code); a sketches; b bigint;
begin
  select * into a from sketches where status = 'ok' and author <> v_me order by random() limit 1;
  if a.id is null then return '[]'::json; end if;
  select id into b from sketches where status = 'ok' and author <> v_me and author <> a.author order by random() limit 1;
  return json_build_array(a.id, b);
end $$;

-- en skiss (bara godkända)
create or replace function sketch_get(p_code text, p_id bigint) returns json
language plpgsql security definer set search_path = public as $$
declare v_me uuid := duel_me(p_code); s sketches;
begin
  select * into s from sketches where id = p_id and status = 'ok';
  if s.id is null then return null; end if;
  return sketch_json(s, v_me);
end $$;

grant execute on function get_duel(text,text), duel_submit(text,text,jsonb,int), duel_progress(text,text,jsonb),
  duel_board(text,text), fem_sketch(text), sketch_get(text,bigint) to anon, authenticated;
