-- ===== Versjakten BETA: Duell – utmana någon live, först rätt vinner =====
create table if not exists duels (
  id bigint generated always as identity primary key,
  code text unique not null,
  challenger uuid not null references profiles(id) on delete cascade,
  opponent uuid references profiles(id) on delete cascade,      -- null = öppen länk, första som går med blir motståndare
  verse int not null,
  status text not null default 'waiting',                        -- waiting | live | done | cancelled
  c_guesses jsonb not null default '[]', o_guesses jsonb not null default '[]',
  c_done boolean not null default false, o_done boolean not null default false,
  c_won boolean not null default false,  o_won boolean not null default false,
  c_points int not null default 0, o_points int not null default 0,
  winner uuid,
  created_at timestamptz not null default now(),
  started_at timestamptz,
  ended_at timestamptz
);
alter table duels enable row level security;
revoke all on duels from anon, authenticated;   -- allt går via funktionerna nedan

create or replace function duel_me(p_code text) returns uuid language plpgsql security definer set search_path = public as $$
declare v uuid; begin
  select id into v from profiles where code = upper(btrim(p_code));
  if v is null then raise exception 'Okänd kod'; end if; return v; end $$;

-- skapa en duell (p_opponent = null → öppen länk)
create or replace function create_duel(p_code text, p_opponent uuid, p_verse int)
returns text language plpgsql security definer set search_path = public as $$
declare v_me uuid := duel_me(p_code); v_code text;
begin
  if p_opponent = v_me then raise exception 'Du kan inte utmana dig själv'; end if;
  if exists (select 1 from duels where challenger = v_me and created_at > now() - interval '3 seconds') then raise exception 'För snabbt'; end if;
  update duels set status = 'cancelled' where challenger = v_me and status = 'waiting';
  loop
    v_code := upper(substr(md5(random()::text), 1, 5));
    exit when not exists (select 1 from duels where code = v_code);
  end loop;
  insert into duels(code, challenger, opponent, verse) values (v_code, v_me, p_opponent, p_verse);
  return v_code;
end $$;

-- läget i en duell (+ ms_to_start så att båda räknar ner samtidigt)
create or replace function get_duel(p_code text, p_duel text)
returns json language plpgsql security definer set search_path = public as $$
declare v_me uuid := duel_me(p_code); d duels;
begin
  select * into d from duels where code = upper(btrim(p_duel));
  if d.id is null then raise exception 'Duellen finns inte'; end if;
  if v_me <> d.challenger and v_me is distinct from d.opponent and d.opponent is not null then raise exception 'Duellen är inte din'; end if;
  return json_build_object('code', d.code, 'challenger', d.challenger, 'opponent', d.opponent, 'verse', d.verse, 'status', d.status,
    'c_guesses', d.c_guesses, 'o_guesses', d.o_guesses, 'c_done', d.c_done, 'o_done', d.o_done, 'c_won', d.c_won, 'o_won', d.o_won,
    'c_points', d.c_points, 'o_points', d.o_points, 'winner', d.winner,
    'ms_to_start', case when d.started_at is null then null else round(extract(epoch from (d.started_at - now())) * 1000) end);
end $$;

-- anta en utmaning (eller gå med via länk)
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
  if d.status = 'waiting' then
    if d.created_at < now() - interval '30 minutes' then raise exception 'Utmaningen har gått ut'; end if;
    update duels set status = 'live', started_at = now() + interval '4 seconds' where id = d.id;
  end if;
  return get_duel(p_code, p_duel);
end $$;

-- avböj / avbryt
create or replace function cancel_duel(p_code text, p_duel text)
returns text language plpgsql security definer set search_path = public as $$
declare v_me uuid := duel_me(p_code);
begin
  update duels set status = 'cancelled' where code = upper(btrim(p_duel)) and status = 'waiting' and (challenger = v_me or opponent = v_me);
  return 'ok';
end $$;

-- spara en gissning; först rätt vinner, båda klara utan rätt → flest poäng (lika = oavgjort)
create or replace function duel_move(p_code text, p_duel text, p_guesses jsonb, p_done boolean, p_won boolean, p_points int)
returns json language plpgsql security definer set search_path = public as $$
declare v_me uuid := duel_me(p_code); d duels; c boolean;
begin
  select * into d from duels where code = upper(btrim(p_duel)) for update;
  if d.id is null then raise exception 'Duellen finns inte'; end if;
  if d.status <> 'live' then return get_duel(p_code, p_duel); end if;
  if jsonb_array_length(p_guesses) > 5 or p_points < 0 or p_points > 80 then raise exception 'Ogiltigt'; end if;
  c := (v_me = d.challenger);
  if not c and v_me is distinct from d.opponent then raise exception 'Duellen är inte din'; end if;
  if c then update duels set c_guesses = p_guesses, c_done = p_done, c_won = p_won, c_points = p_points where id = d.id;
       else update duels set o_guesses = p_guesses, o_done = p_done, o_won = p_won, o_points = p_points where id = d.id; end if;
  select * into d from duels where id = d.id;
  if p_won then
    update duels set winner = v_me, status = 'done', ended_at = now() where id = d.id;
  elsif d.c_done and d.o_done then
    update duels set status = 'done', ended_at = now(),
      winner = case when d.c_points > d.o_points then d.challenger when d.o_points > d.c_points then d.opponent else null end
      where id = d.id;
  end if;
  return get_duel(p_code, p_duel);
end $$;

-- utmaningar till mig som väntar
create or replace function my_duel_invites(p_code text)
returns table(code text, challenger uuid, created_at timestamptz) language plpgsql security definer set search_path = public as $$
declare v_me uuid := duel_me(p_code);
begin
  return query select d.code, d.challenger, d.created_at from duels d
    where d.opponent = v_me and d.status = 'waiting' and d.created_at > now() - interval '30 minutes' order by d.created_at desc;
end $$;

grant execute on function create_duel(text,uuid,int), get_duel(text,text), join_duel(text,text), cancel_duel(text,text),
  duel_move(text,text,jsonb,boolean,boolean,int), my_duel_invites(text) to anon, authenticated;
revoke execute on function duel_me(text) from anon, authenticated, public;
