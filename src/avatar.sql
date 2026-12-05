-- 📸 Egen figur (avatar) i 3D-studion. Sparar bara färger/val – aldrig själva bilden.
alter table profiles add column if not exists avatar jsonb;
grant select (avatar) on profiles to anon, authenticated;

create or replace function save_avatar(p_code text, p_av jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  select p.id into v_id from profiles p where p.code = upper(btrim(p_code));
  if v_id is null then raise exception 'Okänd kod'; end if;
  if p_av is not null and (jsonb_typeof(p_av) <> 'object' or length(p_av::text) > 400) then
    raise exception 'Ogiltig figur';
  end if;
  update profiles set avatar = p_av where id = v_id;
end $$;
grant execute on function save_avatar(text, jsonb) to anon, authenticated;
