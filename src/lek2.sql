-- ===== Versjakten BETA: 👑 Sist kvar (frågesport där fel svar = ute) =====
-- Använder samma rumssystem som Lekarna (lek.sql). Lägger bara till leken 'qz'.
alter table lek_rooms drop constraint if exists lek_rooms_game_check;
alter table lek_rooms add constraint lek_rooms_game_check check (game in ('bluff','tid','visk','qz'));

create or replace function lek_create(p_code text, p_game text) returns text language plpgsql security definer set search_path = public as $$
declare v_me uuid := duel_me(p_code); v_code text; v_id bigint;
begin
  if p_game not in ('bluff','tid','visk','qz') then raise exception 'Okänd lek'; end if;
  if exists (select 1 from lek_rooms where host = v_me and created_at > now() - interval '3 seconds') then raise exception 'För snabbt'; end if;
  loop v_code := upper(substr(md5(random()::text), 1, 5)); exit when not exists (select 1 from lek_rooms where code = v_code); end loop;
  insert into lek_rooms(code, game, host) values (v_code, p_game, v_me) returning id into v_id;
  insert into lek_players(room_id, profile_id) values (v_id, v_me);
  return v_code;
end $$;
