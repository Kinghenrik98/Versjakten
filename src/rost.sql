-- ===== Versjakten: 🎙️ Röstsamtal i rummen (Rita & gissa live, Femkampen live, Med andra ord) =====
-- Ljudet går direkt mellan mobilerna (WebRTC). Databasen förmedlar bara uppkopplingen (vem som är i samtalet + små
-- meddelanden med offer/answer). Allt via EN funktion som pollas ~1 gång/s medan man är i samtalet.
-- p_room = 'r:KOD' (Rita-rum) eller 'l:KOD' (Lekar-rum). Bara den som är med i rummet får vara med i samtalet.
create table if not exists voice_peers (
  room text not null,
  profile_id uuid not null references profiles(id) on delete cascade,
  last_seen timestamptz not null default now(),
  primary key (room, profile_id)
);
create table if not exists voice_sig (
  id bigint generated always as identity primary key,
  room text not null,
  frm uuid not null,
  dst uuid not null,
  data jsonb not null,
  created_at timestamptz not null default now()
);
create index if not exists voice_sig_dst on voice_sig (room, dst, id);
alter table voice_peers enable row level security; alter table voice_sig enable row level security;
revoke all on voice_peers, voice_sig from anon, authenticated;

-- intern: kontrollerar att man är med i rummet och ger rummets namn på formen r:KOD / l:KOD
create or replace function voice_room(p_me uuid, p_room text) returns text language plpgsql security definer set search_path = public as $$
declare k text := lower(substr(btrim(p_room), 1, 1)); c text := upper(substr(btrim(p_room), 3)); ok boolean := false;
begin
  if k = 'r' then
    ok := exists (select 1 from draw_players p join draw_rooms r on r.id = p.room_id where r.code = c and p.profile_id = p_me);
  elsif k = 'l' then
    ok := exists (select 1 from lek_players p join lek_rooms r on r.id = p.room_id where r.code = c and p.profile_id = p_me);
  end if;
  if not ok then raise exception 'Du är inte med i rummet'; end if;
  return k || ':' || c;
end $$;
revoke execute on function voice_room(uuid,text) from anon, authenticated, public;

-- p_join = true: jag är i samtalet (syns för de andra, får mina meddelanden). false: bara titta vilka som är i samtalet.
-- p_out = [{"to":"<profil-id>","d":{...}}] skickas till de andra. p_leave = true: lämna samtalet.
create or replace function voice_sync(p_code text, p_room text, p_since bigint default 0, p_join boolean default false,
  p_out jsonb default '[]'::jsonb, p_leave boolean default false) returns json
language plpgsql security definer set search_path = public as $$
declare me uuid := duel_me(p_code); rm text; m jsonb;
begin
  rm := voice_room(me, p_room);
  if p_leave then
    delete from voice_peers where room = rm and profile_id = me;
    delete from voice_sig where room = rm and (dst = me or frm = me);
    return json_build_object('peers', '[]'::json, 'msgs', '[]'::json);
  end if;
  if p_join then
    if (select count(*) from voice_peers where room = rm and last_seen > now() - interval '10 seconds' and profile_id <> me) >= 8 then
      raise exception 'Samtalet är fullt';
    end if;
    insert into voice_peers(room, profile_id) values (rm, me) on conflict (room, profile_id) do update set last_seen = now();
    if jsonb_typeof(p_out) = 'array' and jsonb_array_length(p_out) <= 20 then
      for m in select * from jsonb_array_elements(p_out) loop
        if length(m::text) < 20000 then
          insert into voice_sig(room, frm, dst, data) values (rm, me, (m->>'to')::uuid, m->'d');
        end if;
      end loop;
    end if;
  end if;
  if random() < 0.05 then
    delete from voice_sig where created_at < now() - interval '2 minutes';
    delete from voice_peers where last_seen < now() - interval '10 minutes';
  end if;
  return json_build_object(
    'peers', (select coalesce(json_agg(profile_id order by profile_id), '[]'::json) from voice_peers
              where room = rm and last_seen > now() - interval '10 seconds'),
    'msgs', (select coalesce(json_agg(json_build_object('id', id, 'f', frm, 'd', data) order by id), '[]'::json)
             from voice_sig where p_join and room = rm and dst = me and id > p_since and created_at > now() - interval '1 minute'));
end $$;
grant execute on function voice_sync(text,text,bigint,boolean,jsonb,boolean) to anon, authenticated;
