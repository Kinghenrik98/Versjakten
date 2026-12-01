-- ===== Versjakten 2026-12-01 10:45: dagsversen också 80/50/40/30/20 (+ 8 p för rätt kapitel eller vers) =====
update beta_scores set points = (array[80,50,40,30,20])[attempts]
  where day = '2026-12-01' and round = 1 and solved and attempts between 1 and 5;
-- dagens vers: Josua 24:15
update beta_scores s set points = 8
  where s.day = '2026-12-01' and s.round = 1 and not s.solved and s.points < 8 and exists (
    select 1 from jsonb_array_elements(s.guesses) g where (g->>'c')::int = 24 or (g->>'v')::int = 15);
