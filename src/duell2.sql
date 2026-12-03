-- ===== Versjakten: fler duelltyper – "steg" (Testamente → grupp → bok → kapitel → vers, närmast vinner)
--       och "fri" (obegränsat med gissningar, minst gissningar vinner). Ingen tid – man spelar när man vill (7 dagar).
alter table duels add column if not exists kind text not null default 'live';   -- live | steg | fri
alter table duels add column if not exists c_res jsonb;
alter table duels add column if not exists o_res jsonb;
alter table duels add column if not exists c_score int;
alter table duels add column if not exists o_score int;

drop function if exists create_duel(text, uuid, int);
create or replace function create_duel(p_code text, p_opponent uuid, p_verse int, p_kind text default 'live')
returns text language plpgsql security definer set search_path = public as $$
declare v_me uuid := duel_me(p_code); v_code text;
begin
  if p_opponent = v_me then raise exception 'Du kan inte utmana dig själv'; end if;
  if p_kind not in ('live','steg','fri') then raise exception 'Okänd duelltyp'; end if;
  if exists (select 1 from duels where challenger = v_me and created_at > now() - interval '3 seconds') then raise exception 'För snabbt'; end if;
  if p_kind = 'live' then update duels set status = 'cancelled' where challenger = v_me and status = 'waiting' and kind = 'live'; end if;
  loop
    v_code := upper(substr(md5(random()::text), 1, 5));
    exit when not exists (select 1 from duels where code = v_code);
  end loop;
  insert into duels(code, challenger, opponent, verse, kind) values (v_code, v_me, p_opponent, p_verse, p_kind);
  return v_code;
end $$;

-- motståndarens resultat visas först när man själv är klar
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
    'created_at', d.created_at,
    'ms_to_start', case when d.started_at is null then null else round(extract(epoch from (d.started_at - now())) * 1000) end);
end $$;

create or replace function join_duel(p_code text, p_duel text)
returns json language plpgsql security definer set search_path = public as $$
declare v_me uuid := duel_me(p_code); d duels;
begin
  select * into d from duels where code = upper(btrim(p_duel)) for update;
  if d.id is null then raise exception 'Duellen finns inte'; end if;
  if d.status = 'cancelled' then raise exception 'Utmaningen är avbruten'; end if;
  if v_me = d.challenger then return get_duel(p_code, p_duel); end if;
  if d.opponent is null then update duels set opponent = v_me where id = d.id; d.opponent := v_me; end if;
  if d.opponent <> v_me then raise exception 'Duellen är inte din'; end if;
  if d.kind = 'live' and d.status = 'waiting' then
    if d.created_at < now() - interval '30 minutes' then raise exception 'Utmaningen har gått ut'; end if;
    update duels set status = 'live', started_at = now() + interval '4 seconds' where id = d.id;
  elsif d.kind <> 'live' and d.status = 'waiting' and d.created_at < now() - interval '7 days' then
    raise exception 'Utmaningen har gått ut';
  end if;
  return get_duel(p_code, p_duel);
end $$;

-- spara mitt resultat i en duell utan tid; högst p_score vinner (lika = oavgjort)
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

drop function if exists my_duel_invites(text);
create or replace function my_duel_invites(p_code text)
returns table(code text, challenger uuid, created_at timestamptz, kind text) language plpgsql security definer set search_path = public as $$
declare v_me uuid := duel_me(p_code);
begin
  return query select d.code, d.challenger, d.created_at, d.kind from duels d
    where d.opponent = v_me and d.status = 'waiting' and not d.o_done
      and d.created_at > now() - case when d.kind = 'live' then interval '30 minutes' else interval '7 days' end
    order by d.created_at desc;
end $$;

-- mina senaste dueller utan tid (för listan "Dina dueller")
create or replace function my_duels(p_code text)
returns json language plpgsql security definer set search_path = public as $$
declare v_me uuid := duel_me(p_code);
begin
  return coalesce((select json_agg(x order by x.created_at desc) from (
    select d.code, d.kind, d.status, d.challenger, d.opponent, d.winner, d.created_at,
      case when d.challenger = v_me then d.c_done else d.o_done end as me_done,
      case when d.challenger = v_me then d.o_done else d.c_done end as op_done
    from duels d
    where d.kind <> 'live' and (d.challenger = v_me or d.opponent = v_me) and d.status <> 'cancelled'
      and d.created_at > now() - interval '14 days'
    order by d.created_at desc limit 15) x), '[]'::json);
end $$;

grant execute on function create_duel(text,uuid,int,text), get_duel(text,text), join_duel(text,text), duel_submit(text,text,jsonb,int),
  my_duel_invites(text), my_duels(text) to anon, authenticated;
