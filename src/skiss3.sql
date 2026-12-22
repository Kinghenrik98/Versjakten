-- skiss3.sql (2026-12-22): Rita & gissa – skisser: "Går inte att gissa" + rita om sina egna teckningar.
-- • sketch_vote: den som gissat på en teckning kan rösta att den inte går att gissa. Vid 2 röster får teckningen
--   status 'redo' = visas inte för fler förrän tecknaren ritat om den.
-- • sketch_redo: tecknaren byter ut sin egen teckning (samma ord). Gamla gissningar och röster tas bort, så alla får gissa på den nya.
-- • sketch_mine skickar också votes + prompt och tar 100 rader; sketch_json skickar votes + voted.
-- Del 1
create table if not exists sketch_votes (
  sketch_id bigint not null references sketches(id) on delete cascade,
  profile_id uuid not null references profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (sketch_id, profile_id)
);
alter table sketch_votes enable row level security;
revoke all on sketch_votes from anon, authenticated;

create or replace function sketch_vote(p_code text, p_id bigint) returns json language plpgsql security definer set search_path = public as $$
declare v_me uuid := duel_me(p_code); s sketches; n int;
begin
  select * into s from sketches where id = p_id;
  if s.id is null then raise exception 'Teckningen finns inte'; end if;
  if s.author = v_me then raise exception 'Det är din egen teckning'; end if;
  if not exists (select 1 from sketch_plays where sketch_id = p_id and profile_id = v_me) then raise exception 'Gissa på teckningen först'; end if;
  insert into sketch_votes(sketch_id, profile_id) values (p_id, v_me) on conflict do nothing;
  select count(*) into n from sketch_votes where sketch_id = p_id;
  if n >= 2 and s.status = 'ok' then update sketches set status = 'redo' where id = p_id; end if;
  return json_build_object('votes', n, 'redo', n >= 2);
end $$;

create or replace function sketch_redo(p_code text, p_id bigint, p_data jsonb, p_dur int) returns json language plpgsql security definer set search_path = public as $$
declare v_me uuid := duel_me(p_code); s sketches;
begin
  select * into s from sketches where id = p_id and author = v_me;
  if s.id is null then raise exception 'Teckningen finns inte'; end if;
  if s.status not in ('ok', 'redo') then raise exception 'Teckningen går inte att rita om just nu'; end if;
  if jsonb_typeof(p_data->'s') <> 'array' or jsonb_array_length(p_data->'s') = 0 then raise exception 'Teckningen är tom'; end if;
  if pg_column_size(p_data) > 300000 then raise exception 'Teckningen är för stor'; end if;
  update sketches set data = p_data, dur_ms = greatest(0, least(coalesce(p_dur, 0), 600000)), status = 'ok', approved_at = now() where id = p_id;
  delete from sketch_votes where sketch_id = p_id;
  delete from sketch_plays where sketch_id = p_id;
  return json_build_object('id', p_id, 'status', 'ok');
end $$;
grant execute on function sketch_vote(text,bigint), sketch_redo(text,bigint,jsonb,int) to anon, authenticated;

-- Del 2
create or replace function sketch_mine(p_code text) returns json language plpgsql security definer set search_path = public as $$
declare v_me uuid := duel_me(p_code);
begin
  return (select coalesce(json_agg(json_build_object('id', s.id, 'word', s.word, 'prompt', s.prompt, 'status', s.status, 'at', s.created_at,
      'votes', (select count(*) from sketch_votes where sketch_id = s.id),
      'n', (select count(*) from sketch_plays where sketch_id = s.id),
      'ok', (select count(*) from sketch_plays where sketch_id = s.id and solved)) order by s.id desc), '[]')
    from (select * from sketches where author = v_me and status <> 'no' order by id desc limit 100) s);
end $$;

create or replace function sketch_json(s sketches, v_me uuid) returns json language sql stable security definer set search_path = public as $$
  select json_build_object('id', s.id, 'word', s.word, 'prompt', s.prompt, 'data', s.data, 'dur', s.dur_ms,
    'author', s.author, 'author_name', (select name from profiles where id = s.author), 'status', s.status,
    'n', (select count(*) from sketch_plays where sketch_id = s.id),
    'ok', (select count(*) from sketch_plays where sketch_id = s.id and solved),
    'votes', (select count(*) from sketch_votes where sketch_id = s.id),
    'voted', exists (select 1 from sketch_votes where sketch_id = s.id and profile_id = v_me),
    'mine', (select json_build_object('ms', ms, 'wrong', wrong, 'solved', solved) from sketch_plays where sketch_id = s.id and profile_id = v_me));
$$;
revoke execute on function sketch_json(sketches, uuid) from public, anon, authenticated;
