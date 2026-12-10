-- =====================================================================
--  HAPPY ROOMIE · Datos de demo (correr DESPUÉS de crear las cuentas)
-- =====================================================================
--  1. Creen 3 cuentas en la app, creen un hogar y únanse los 3 con el código.
--  2. Pongan aquí el nombre exacto del hogar y corran este script en SQL Editor.
--  Resultado: 3 semanas de historial → el 1º en unirse queda "roomie ejemplar",
--  el 2º "cumplidor promedio" y el 3º "el que nunca lava la loza".
-- =====================================================================
do $$
declare
  v_household_name text := 'Depto Demo';           -- ← CAMBIAR
  h uuid; m record; ch record; d int; r float; st instance_status;
  reliability float[] := array[0.95, 0.70, 0.30];   -- prob. de cumplir a tiempo por miembro
begin
  select id into h from households where name = v_household_name order by created_at desc limit 1;
  if h is null then raise exception 'No existe el hogar %', v_household_name; end if;

  if not exists (select 1 from chores where household_id = h) then
    insert into chores (household_id, title, category, interval_days, weight) values
      (h, 'Lavar la loza',        'cocina',   1, 1),
      (h, 'Sacar la basura',      'basura',   2, 1),
      (h, 'Aspirar el living',    'limpieza', 7, 2),
      (h, 'Limpiar el baño',      'limpieza', 7, 3),
      (h, 'Ordenar la cocina',    'orden',    3, 1);
  end if;

  for m in select user_id, row_number() over (order by joined_at) as n
             from household_members where household_id = h loop
    for ch in select * from chores where household_id = h loop
      for d in 1..21 loop
        continue when d % ch.interval_days <> 0;
        r := random();
        st := case when m.n = 1 and d <= 6                           then 'done'  -- racha 🔥 para el ejemplar
                   when r < reliability[least(m.n, 3)]               then 'done'
                   when r < reliability[least(m.n, 3)] + 0.15        then 'late'
                   else 'missed' end;
        insert into chore_instances (chore_id, household_id, assignee_id, due_at, status, completed_at)
        values (ch.id, h, m.user_id, now() - make_interval(days => d), st,
                case when st = 'done' then now() - make_interval(days => d, hours => 2)
                     when st = 'late' then now() - make_interval(days => d) + interval '5 hours' end);
      end loop;
    end loop;
    perform recompute_score(m.user_id);
    update profiles set passport_public = true, looking_for_roommate = true where id = m.user_id;
  end loop;
end $$;

select p.full_name, p.score, p.passport_slug
  from profiles p join household_members hm on hm.user_id = p.id
  join households h on h.id = hm.household_id
 where h.name = 'Depto Demo'                        -- ← CAMBIAR
 order by p.score desc;
