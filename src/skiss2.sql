-- skiss2.sql (2026-12-09): notis till tecknaren när någon gissat rätt på hens teckning (Rita & gissa – skisser).
-- Skickas vid rätt gissning nr 1, 2, 3, 5, 10, 20 och 40 per teckning (annars blir det för många). Missade gissningar ger ingen notis.
-- Kräver att Edge Function "notify" är omdeployad med typen sketch.
create or replace function sketch_plays_notify() returns trigger language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if not new.solved then return new; end if;
  select count(*) into n from sketch_plays where sketch_id = new.sketch_id and solved;
  if n in (1, 2, 3, 5, 10, 20, 40) then
    perform notify_push(jsonb_build_object('type', 'sketch', 'id', new.sketch_id, 'by', new.profile_id));
  end if;
  return new;
exception when others then return new; -- en misslyckad notis får aldrig stoppa gissningen
end $$;
drop trigger if exists sketch_plays_notify on sketch_plays;
create trigger sketch_plays_notify after insert on sketch_plays for each row execute function sketch_plays_notify();
