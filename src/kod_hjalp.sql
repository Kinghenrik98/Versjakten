-- Kodhjälp (2026-12-09): admin kan se en spelares personliga kod för att hjälpa den som glömt sin.
create or replace function admin_user_code(p_code text, p_user uuid) returns text
language plpgsql stable security definer set search_path = public as $$
declare v text;
begin
  perform vj_admin_id(p_code);
  select p.code into v from profiles p where p.id = p_user;
  return v;
end $$;
revoke all on function admin_user_code(text, uuid) from public;
grant execute on function admin_user_code(text, uuid) to anon, authenticated;
