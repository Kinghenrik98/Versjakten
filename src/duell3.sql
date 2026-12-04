-- ===== Versjakten: utmana flera i dueller utan tid =====
-- Samma länk kan öppnas av flera: den första blir motståndare, alla andra får en egen kopia (samma vers, utmanarens resultat).
-- duel_invite: utmanaren skickar sin klara duell till fler personer direkt (utan länk).
create or replace function duel_clone(p_src duels, p_opp uuid) returns text
language plpgsql security definer set search_path = public as $$
declare v_code text;
begin
  loop
    v_code := upper(substr(md5(random()::text), 1, 5));
    exit when not exists (select 1 from duels where code = v_code);
  end loop;
  insert into duels(code, challenger, opponent, verse, kind, status, c_res, c_score, c_done, c_guesses)
    values (v_code, p_src.challenger, p_opp, p_src.verse, p_src.kind, 'waiting', p_src.c_res, p_src.c_score, p_src.c_done, p_src.c_guesses);
  return v_code;
end $$;
revoke execute on function duel_clone(duels, uuid) from anon, authenticated, public;

create or replace function join_duel(p_code text, p_duel text)
returns json language plpgsql security definer set search_path = public as $$
declare v_me uuid := duel_me(p_code); d duels; v_new text;
begin
  select * into d from duels where code = upper(btrim(p_duel)) for update;
  if d.id is null then raise exception 'Duellen finns inte'; end if;
  if d.status = 'cancelled' then raise exception 'Utmaningen är avbruten'; end if;
  if v_me = d.challenger then return get_duel(p_code, p_duel); end if;
  if d.opponent is null then update duels set opponent = v_me where id = d.id; d.opponent := v_me; end if;
  if d.opponent <> v_me then
    if d.kind = 'live' then raise exception 'Duellen är inte din'; end if;
    -- länken har redan använts av någon annan: har jag redan en kopia av samma utmaning? annars skapa en
    select code into v_new from duels where kind = d.kind and verse = d.verse and challenger = d.challenger and opponent = v_me
      and created_at > now() - interval '7 days' order by created_at desc limit 1;
    if v_new is null then v_new := duel_clone(d, v_me); end if;
    return get_duel(p_code, v_new);
  end if;
  if d.kind = 'live' and d.status = 'waiting' then
    if d.created_at < now() - interval '30 minutes' then raise exception 'Utmaningen har gått ut'; end if;
    update duels set status = 'live', started_at = now() + interval '4 seconds' where id = d.id;
  elsif d.kind <> 'live' and d.status = 'waiting' and d.created_at < now() - interval '7 days' then
    raise exception 'Utmaningen har gått ut';
  end if;
  return get_duel(p_code, p_duel);
end $$;

-- skicka samma utmaning till fler (bara utmanaren, bara dueller utan tid)
create or replace function duel_invite(p_code text, p_duel text, p_opponent uuid)
returns text language plpgsql security definer set search_path = public as $$
declare v_me uuid := duel_me(p_code); d duels; v_new text;
begin
  select * into d from duels where code = upper(btrim(p_duel));
  if d.id is null then raise exception 'Duellen finns inte'; end if;
  if d.challenger <> v_me then raise exception 'Bara den som utmanade kan bjuda in fler'; end if;
  if d.kind = 'live' then raise exception 'Fel duelltyp'; end if;
  if p_opponent = v_me then raise exception 'Du kan inte utmana dig själv'; end if;
  if d.opponent = p_opponent then return d.code; end if;
  select code into v_new from duels where kind = d.kind and verse = d.verse and challenger = v_me and opponent = p_opponent
    and created_at > now() - interval '7 days' limit 1;
  if v_new is not null then return v_new; end if;
  return duel_clone(d, p_opponent);
end $$;
grant execute on function join_duel(text,text), duel_invite(text,text,uuid) to anon, authenticated;
