-- ===== Versjakten: 🎙️ Samtalslobby (2026-12-19) – samtalet ligger kvar när man byter spel =====
-- Samtalet hör inte längre till ett spelrum utan till en egen samtalslobby 'p:KOD'.
-- Spelrum (r:KOD Rita, l:KOD Lekar, d:KOD Versduell) kopplas till lobbyn (voice_links), så den som går in i
-- rummet ser "Gå med i samtalet". voice_party.game = vilket spel lobbyn är i just nu (så de andra kan hänga på).
-- Kräver rost.sql (voice_peers, voice_sig, voice_room). Gamla voice_sync lämnas orörd (gamla appar).
create table if not exists voice_links (
  room text primary key,           -- r:KOD / l:KOD / d:KOD
  party text not null,             -- p:KOD
  created_at timestamptz not null default now()
);
create table if not exists voice_party (
  party text primary key,
  game jsonb,
  updated_at timestamptz not null default now()
);
alter table voice_links enable row level security; alter table voice_party enable row level security;
revoke all on voice_links, voice_party from anon, authenticated;

-- intern: som voice_room men klarar även d:KOD (live-duell) och p:KOD (samtalslobby, koden är nyckeln)
create or replace function voice_room2(p_me uuid, p_room text) returns text language plpgsql security definer set search_path = public as $$
declare k text := lower(substr(btrim(p_room), 1, 1)); c text := upper(substr(btrim(p_room), 3));
begin
  if k = 'p' then
    if c !~ '^[A-Z0-9]{8,16}$' then raise exception 'Fel samtalskod'; end if;
    return 'p:' || c;
  elsif k = 'd' then
    if not exists (select 1 from duels where upper(code) = c and (challenger = p_me or opponent = p_me)) then
      raise exception 'Du är inte med i duellen';
    end if;
    return 'd:' || c;
  end if;
  return voice_room(p_me, p_room);
end $$;
revoke execute on function voice_room2(uuid,text) from anon, authenticated, public;

-- interna hjälpare (håller voice_sync2 kort)
create or replace function voice_peers_j(p_pty text) returns json language sql security definer set search_path = public as $$
  select coalesce(json_agg(profile_id order by profile_id), '[]'::json) from voice_peers
  where p_pty is not null and room = p_pty and last_seen > now() - interval '10 seconds' $$;
create or replace function voice_clean() returns void language sql security definer set search_path = public as $$
  delete from voice_sig where created_at < now() - interval '2 minutes';
  delete from voice_peers where last_seen < now() - interval '10 minutes';
  delete from voice_links where created_at < now() - interval '2 days';
  delete from voice_party where updated_at < now() - interval '2 days' $$;
create or replace function voice_put(p_pty text, p_me uuid, p_link text, p_game jsonb, p_out jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare lk text; m jsonb;
begin
  if p_link is not null and p_link <> '' then
    lk := voice_room2(p_me, p_link);
    if left(lk, 2) <> 'p:' then
      insert into voice_links(room, party) values (lk, p_pty) on conflict (room) do update set party = excluded.party, created_at = now()
        where not exists (select 1 from voice_peers v where v.room = voice_links.party and v.last_seen > now() - interval '10 seconds');
    end if;
  end if;
  if p_game is not null and length(p_game::text) < 400 then
    insert into voice_party(party, game) values (p_pty, p_game) on conflict (party) do update set game = excluded.game, updated_at = now();
  end if;
  if jsonb_typeof(p_out) = 'array' and jsonb_array_length(p_out) <= 20 then
    for m in select * from jsonb_array_elements(p_out) loop
      if length(m::text) < 20000 then insert into voice_sig(room, frm, dst, data) values (p_pty, p_me, (m->>'to')::uuid, m->'d'); end if;
    end loop;
  end if;
end $$;
revoke execute on function voice_peers_j(text), voice_clean(), voice_put(text,uuid,text,jsonb,jsonb) from anon, authenticated, public;

-- p_room = p:KOD (samtalet) eller ett spelrum (bara titta: vilken lobby är kopplad + vilka pratar).
-- p_link = spelrum att koppla till lobbyn (man måste vara med i rummet). p_game = {k,t,by} lobbyn är i det spelet nu.
create or replace function voice_sync2(p_code text, p_room text, p_since bigint default 0, p_join boolean default false,
  p_out jsonb default '[]'::jsonb, p_leave boolean default false, p_link text default null, p_game jsonb default null) returns json
language plpgsql security definer set search_path = public as $$
declare me uuid := duel_me(p_code); rm text; pty text;
begin
  rm := voice_room2(me, p_room);
  if left(rm, 2) = 'p:' then pty := rm;
  else
    select party into pty from voice_links where room = rm;
    return json_build_object('party', pty, 'peers', voice_peers_j(pty), 'game', (select game from voice_party where party = pty), 'msgs', '[]'::json);
  end if;
  if p_leave then
    delete from voice_peers where room = pty and profile_id = me;
    delete from voice_sig where room = pty and (dst = me or frm = me);
    return json_build_object('party', pty, 'peers', '[]'::json, 'msgs', '[]'::json);
  end if;
  if p_join then
    if (select count(*) from voice_peers where room = pty and last_seen > now() - interval '10 seconds' and profile_id <> me) >= 8 then
      raise exception 'Samtalet är fullt';
    end if;
    insert into voice_peers(room, profile_id) values (pty, me) on conflict (room, profile_id) do update set last_seen = now();
    perform voice_put(pty, me, p_link, p_game, p_out);
  end if;
  if random() < 0.05 then perform voice_clean(); end if;
  return json_build_object('party', pty, 'peers', voice_peers_j(pty), 'game', (select game from voice_party where party = pty),
    'msgs', (select coalesce(json_agg(json_build_object('id', id, 'f', frm, 'd', data) order by id), '[]'::json)
             from voice_sig where p_join and room = pty and dst = me and id > p_since and created_at > now() - interval '1 minute'));
end $$;
grant execute on function voice_sync2(text,text,bigint,boolean,jsonb,boolean,text,jsonb) to anon, authenticated;
