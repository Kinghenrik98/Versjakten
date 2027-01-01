-- ===== Versjakten: 🧱 Babels torn – topplista (2027-01-01) =====
-- Ett bästa resultat per profil: högsta tornet (våningar), vid lika flest poäng. Allt går via RPC med personlig kod (som övriga spel).
-- Utan den här filen fungerar spelet ändå: appen visar då bara det egna rekordet (sparat i mobilen) och skickar upp det när topplistan finns.
-- Går att köra flera gånger. Körs i två delar via förifyllda länkar, del 1 FÖRST (tabellen + tower_submit), sen del 2 (tower_top = själva listan + plats).

-- ---------- del 1 ----------
create table if not exists tower_scores (
  profile_id uuid primary key references profiles(id) on delete cascade,
  floors int not null,
  points int not null default 0,
  runs int not null default 1,
  best_at timestamptz not null default now(),
  last_at timestamptz not null default now());
alter table tower_scores enable row level security;
revoke all on tower_scores from anon, authenticated;

create or replace function tower_submit(p_code text, p_floors int, p_points int) returns json
language plpgsql security definer set search_path = public as $$
declare v_me uuid := duel_me(p_code); o tower_scores; rec boolean;
begin
  if p_floors is null or p_floors < 1 or p_floors > 400 or p_points is null or p_points < 0 or p_points > p_floors * 60 then raise exception 'Ogiltigt resultat'; end if;
  select * into o from tower_scores where profile_id = v_me for update;
  rec := o.profile_id is null or p_floors > o.floors or (p_floors = o.floors and p_points > o.points);
  if o.profile_id is null then insert into tower_scores(profile_id, floors, points) values (v_me, p_floors, p_points);
  elsif rec then update tower_scores set floors = p_floors, points = p_points, runs = runs + 1, best_at = now(), last_at = now() where profile_id = v_me;
  else update tower_scores set runs = runs + 1, last_at = now() where profile_id = v_me; end if;
  return json_build_object('record', rec, 'best_floors', case when rec then p_floors else o.floors end, 'best_points', case when rec then p_points else o.points end);
end $$;
grant execute on function tower_submit(text, int, int) to anon, authenticated;

-- ---------- del 2 ----------
create or replace function tower_top(p_code text, p_limit int default 50) returns json
language plpgsql security definer set search_path = public as $$
declare v_me uuid := duel_me(p_code); o tower_scores; rk int;
begin
  select * into o from tower_scores where profile_id = v_me;
  if o.profile_id is not null then
    select 1 + count(*) into rk from tower_scores t join profiles p on p.id = t.profile_id
      where p.name not like '\_\_%' and (t.floors > o.floors or (t.floors = o.floors and t.points > o.points));
  end if;
  return json_build_object(
    'rows', (select coalesce(json_agg(json_build_object('id', x.profile_id, 'f', x.floors, 'p', x.points) order by x.floors desc, x.points desc, x.best_at), '[]'::json)
      from (select t.* from tower_scores t join profiles p on p.id = t.profile_id where p.name not like '\_\_%'
        order by t.floors desc, t.points desc, t.best_at limit least(greatest(coalesce(p_limit, 50), 1), 200)) x),
    'n', (select count(*) from tower_scores t join profiles p on p.id = t.profile_id where p.name not like '\_\_%'),
    'me', case when o.profile_id is null then null else json_build_object('rank', rk, 'f', o.floors, 'p', o.points) end);
end $$;
grant execute on function tower_top(text, int) to anon, authenticated;
