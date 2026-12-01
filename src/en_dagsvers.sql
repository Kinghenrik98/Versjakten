-- ===== Versjakten 2026-12-01: 1 dagsvers + 4 extra för gruppen, nya poäng 75/40 =====
-- 1) Tillåt de nya poängen (40 och 75) när resultat sparas
create or replace function submit_score(p_code text, p_day date, p_round int, p_attempts int, p_solved boolean, p_points int, p_guesses jsonb)
returns text language plpgsql security definer set search_path = public as $$
declare v_id uuid; v_today date := (now() at time zone 'Europe/Stockholm')::date;
begin
  select p.id into v_id from profiles p where p.code = upper(btrim(p_code));
  if v_id is null then raise exception 'Okänd kod'; end if;
  if p_day < v_today - 1 or p_day > v_today + 1 then raise exception 'Fel dag'; end if;
  if p_round not between 1 and 3 or p_points not in (0,5,8,10,15,25,35,40,50,75) then raise exception 'Ogiltigt resultat'; end if;
  insert into beta_scores(profile_id, day, round, attempts, solved, points, guesses)
  values (v_id, p_day, p_round, p_attempts, p_solved, p_points, p_guesses)
  on conflict (profile_id, day, round) do nothing;
  if found then return 'ok'; else return 'exists'; end if;
end $$;

create or replace function submit_group_score(p_code text, p_group bigint, p_day date, p_round int,
  p_attempts int, p_solved boolean, p_points int, p_guesses jsonb)
returns text language plpgsql security definer set search_path = public as $$
declare v uuid; v_today date := (now() at time zone 'Europe/Stockholm')::date;
begin
  v := vj_member(p_code, p_group);
  if p_day < v_today - 1 or p_day > v_today + 1 then raise exception 'Fel dag'; end if;
  if p_round not between 1 and 5 or p_points not in (0,5,8,10,15,25,35,40,50,75) then raise exception 'Ogiltigt resultat'; end if;
  insert into group_scores(group_id, profile_id, day, round, attempts, solved, points, guesses)
  values (p_group, v, p_day, p_round, p_attempts, p_solved, p_points, p_guesses)
  on conflict (group_id, profile_id, day, round) do nothing;
  if found then return 'ok'; else return 'exists'; end if;
end $$;

-- 2) Räkna om dagens poäng (Lukas m.fl. som spelade före bytet): vers 2–5 är nu gruppens extra
update beta_scores set points = (array[75,40,25,15,10])[attempts]
  where day = '2026-12-01' and round in (2,3) and solved and attempts between 1 and 5;
update group_scores set points = (array[75,40,25,15,10])[attempts]
  where day = '2026-12-01' and round >= 2 and solved and attempts between 1 and 5;

-- Ej klarade vers 2 (Hesekiel 37:4) och vers 3 (Predikaren 1:9): 8 p om rätt kapitel eller vers
update beta_scores s set points = 8
  where s.day = '2026-12-01' and not s.solved and s.points < 8 and exists (
    select 1 from jsonb_array_elements(s.guesses) g
    where (s.round = 2 and ((g->>'c')::int = 37 or (g->>'v')::int = 4))
       or (s.round = 3 and ((g->>'c')::int = 1  or (g->>'v')::int = 9)));
