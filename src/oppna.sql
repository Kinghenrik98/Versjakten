-- Pågående spel på startsidan: my_duels skickar också verse (fröet) så kopior av samma utmaning kan slås ihop.
create or replace function my_duels(p_code text)
returns json language plpgsql security definer set search_path = public as $$
declare v_me uuid := duel_me(p_code);
begin
  return coalesce((select json_agg(x order by x.created_at desc) from (
    select d.code, d.kind, d.status, d.challenger, d.opponent, d.winner, d.created_at, d.verse,
      case when d.challenger = v_me then d.c_done else d.o_done end as me_done,
      case when d.challenger = v_me then d.o_done else d.c_done end as op_done
    from duels d
    where d.kind <> 'live' and (d.challenger = v_me or d.opponent = v_me) and d.status <> 'cancelled'
      and d.created_at > now() - interval '14 days'
    order by d.created_at desc limit 30) x), '[]'::json);
end $$;
