-- Engelska är standardspråket. Byt namn på de förinställda pipeline-stegen till engelsk terminologi,
-- men bara de som fortfarande har sina ursprungliga svenska namn (egna namn lämnas orörda).
update public.stages s set name = m.en
from (values
  ('Kvalificering', 'Qualification'),
  ('Behovsanalys', 'Discovery'),
  ('Offert', 'Proposal'),
  ('Förhandling', 'Negotiation'),
  ('Vunnen', 'Closed won'),
  ('Förlorad', 'Closed lost')
) as m(sv, en)
where s.name = m.sv;
