-- Logga in med namn (2026-12-10): appen hittar profilen i den publika listan och hämtar koden med id.
-- Admin-profiler kräver fortfarande personlig kod.
create or replace function login_name(p_id uuid)
returns table(id uuid, name text, church text, emoji text, code text)
language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from profiles p where p.id = p_id and p.is_admin) then
    raise exception 'Den här profilen loggar in med kod';
  end if;
  return query select p.id, p.name, p.church, p.emoji, p.code from profiles p where p.id = p_id;
end $$;
revoke all on function login_name(uuid) from public;
grant execute on function login_name(uuid) to anon, authenticated;
