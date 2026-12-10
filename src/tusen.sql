-- 🎚️ 0 till 1000: inbjudningslistan skickar också verse (fröet), så appen kan visa "0 till 1000" i stället för "Närmast vinner".
drop function if exists my_duel_invites(text);
create function my_duel_invites(p_code text)
returns table(code text, challenger uuid, created_at timestamptz, kind text, verse int) language plpgsql security definer set search_path = public as $$
declare v_me uuid := duel_me(p_code);
begin
  return query select d.code, d.challenger, d.created_at, d.kind, d.verse from duels d
    where d.opponent = v_me and d.status = 'waiting' and not d.o_done
      and d.created_at > now() - case when d.kind = 'live' then interval '30 minutes' else interval '7 days' end
    order by d.created_at desc;
end $$;
grant execute on function my_duel_invites(text) to anon, authenticated;
