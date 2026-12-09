-- duell6.sql (2026-12-09): notiser för dueller utan tid.
--  • båda har spelat  → notis till den som spelade FÖRST ("X har spelat – se vem som vann")
--  • motståndaren spelar före utmanaren → notis till utmanaren ("din tur")
-- (Utmanaren spelar först → ingen ny notis; motståndaren har redan fått "X utmanar dig".)
-- Kräver att Edge Function "notify" är omdeployad med typerna duel_done / duel_turn. Kör efter duell5.sql.
create or replace function duels_notify_upd() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.kind = 'live' or new.opponent is null or new.status = 'cancelled' then return new; end if;
  if new.c_done and new.o_done and not (old.c_done and old.o_done) then
    perform notify_push(jsonb_build_object('type', 'duel_done', 'code', new.code,
      'to', case when old.c_done then 'c' else 'o' end));
  elsif new.o_done and not old.o_done and not new.c_done then
    perform notify_push(jsonb_build_object('type', 'duel_turn', 'code', new.code));
  end if;
  return new;
exception when others then return new; -- en misslyckad notis får aldrig stoppa duellen
end $$;
drop trigger if exists duels_notify_upd on duels;
create trigger duels_notify_upd after update of c_done, o_done on duels for each row execute function duels_notify_upd();
