-- ===== Versjakten: Maraton som pågår (syns i topplistan, t.ex. "på 49") =====
create table if not exists marathon_live (
  profile_id uuid primary key references profiles(id) on delete cascade,
  length int not null,
  updated_at timestamptz default now()
);
alter table marathon_live enable row level security;
drop policy if exists "läs pågående maraton" on marathon_live;
create policy "läs pågående maraton" on marathon_live for select using (true);
revoke all on marathon_live from anon, authenticated;
grant select on marathon_live to anon, authenticated;

-- p_length > 0: sparar hur långt man kommit. p_length = 0: loppet är slut, raden tas bort.
create or replace function marathon_progress(p_code text, p_length int)
returns text language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  select p.id into v_id from profiles p where p.code = upper(btrim(p_code));
  if v_id is null then raise exception 'Okänd kod'; end if;
  if p_length < 0 or p_length > 2000 then raise exception 'Ogiltigt resultat'; end if;
  if p_length = 0 then
    delete from marathon_live where profile_id = v_id;
  else
    insert into marathon_live(profile_id, length, updated_at) values (v_id, p_length, now())
    on conflict (profile_id) do update set length = excluded.length, updated_at = now();
  end if;
  return 'ok';
end $$;
grant execute on function marathon_progress(text,int) to anon, authenticated;
