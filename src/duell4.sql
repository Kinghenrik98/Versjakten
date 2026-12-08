-- ===== Versjakten: fyra nya duelltyper (2026-12-08) =====
-- ord = 🌫️ Färre ord, karta = 🗺️ Var hände det?, vem = 🕵️ Vem är jag?, tal = 🔢 Närmast vinner.
-- Alla är dueller utan tid (duel_submit, högst score vinner). verse = slumpfrö för frågorna.
-- 'fri' (Obegränsat) finns kvar här så att gamla dueller går att spela klart, men syns inte i menyn.
create or replace function create_duel(p_code text, p_opponent uuid, p_verse int, p_kind text default 'live')
returns text language plpgsql security definer set search_path = public as $$
declare v_me uuid := duel_me(p_code); v_code text;
begin
  if p_opponent = v_me then raise exception 'Du kan inte utmana dig själv'; end if;
  if p_kind not in ('live','steg','fri','ord','karta','vem','tal') then raise exception 'Okänd duelltyp'; end if;
  if exists (select 1 from duels where challenger = v_me and created_at > now() - interval '3 seconds') then raise exception 'För snabbt'; end if;
  if p_kind = 'live' then update duels set status = 'cancelled' where challenger = v_me and status = 'waiting' and kind = 'live'; end if;
  loop
    v_code := upper(substr(md5(random()::text), 1, 5));
    exit when not exists (select 1 from duels where code = v_code);
  end loop;
  insert into duels(code, challenger, opponent, verse, kind) values (v_code, v_me, p_opponent, p_verse, p_kind);
  return v_code;
end $$;
grant execute on function create_duel(text,uuid,int,text) to anon, authenticated;
