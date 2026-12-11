-- =====================================================================
--  HAPPY ROOMIE · Preparar la demo (correr UNA vez en SQL Editor)
-- =====================================================================
--  Crea:
--   • Hogar "Depto Demo" con código de invitación fijo  DEMO01
--   • 2 roomies ficticios dentro (Beto 🙂 y Caro 😬) con 3 semanas de historial
--   • 5 perfiles ficticios con pasaporte público para /explorar
--   • Trigger: quien se una con DEMO01 recibe historial de "roomie ejemplar"
--     y tareas pendientes listas para la foto en vivo.
--  Los usuarios ficticios NO tienen contraseña: nadie puede iniciar sesión con ellos.
-- =====================================================================

do $$
declare
  h      uuid := 'd0000000-0000-0000-0000-0000000000d1';
  hx     uuid := 'd0000000-0000-0000-0000-0000000000d2';  -- hogar oculto para el historial de /explorar
  beto   uuid := 'd0000000-0000-0000-0000-000000000b01';
  caro   uuid := 'd0000000-0000-0000-0000-000000000c01';
  people jsonb := '[
    {"id":"d0000000-0000-0000-0000-0000000000e1","name":"Valentina Soto","city":"Providencia","bio":"Ordenada, amo cocinar los domingos. Cero fiestas entre semana.","rel":0.97},
    {"id":"d0000000-0000-0000-0000-0000000000e2","name":"Matías Fuentes","city":"Ñuñoa","bio":"Ingeniero, trabajo híbrido. Tengo un gato muy tranquilo 🐈","rel":0.90},
    {"id":"d0000000-0000-0000-0000-0000000000e3","name":"Javiera Rojas","city":"Santiago Centro","bio":"Estudiante de diseño. Busco depto cerca del metro.","rel":0.80},
    {"id":"d0000000-0000-0000-0000-0000000000e4","name":"Tomás Pérez","city":"Las Condes","bio":"Me gusta el orden y las plantas 🌿","rel":0.65},
    {"id":"d0000000-0000-0000-0000-0000000000e5","name":"Felipe Araya","city":"Ñuñoa","bio":"Músico. Prometo bajar el volumen.","rel":0.40}
  ]';
  p jsonb; ch record; d int; r float; st instance_status; rel float; uid uuid; ix int := 0;
begin
  if exists (select 1 from households where invite_code = 'DEMO01') then
    raise notice 'La demo ya estaba creada'; return;
  end if;

  -- ---------- usuarios ficticios (sin contraseña) ----------
  insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data, raw_app_meta_data,
                          created_at, updated_at, confirmation_token, recovery_token, email_change_token_new, email_change)
  select x.id, '00000000-0000-0000-0000-000000000000'::uuid, 'authenticated', 'authenticated', x.email,
         jsonb_build_object('full_name', x.name), '{"provider":"email","providers":["email"]}'::jsonb,
         now() - interval '40 days', now(), '', '', '', ''
    from (values (beto, 'beto.demo@happyroomie.app', 'Beto Muñoz'),
                 (caro, 'caro.demo@happyroomie.app', 'Caro Silva')) as x(id, email, name)
  union all
  select (e->>'id')::uuid, '00000000-0000-0000-0000-000000000000'::uuid, 'authenticated', 'authenticated',
         'explora' || row_number() over () || '.demo@happyroomie.app',
         jsonb_build_object('full_name', e->>'name'), '{"provider":"email","providers":["email"]}'::jsonb,
         now() - interval '90 days', now(), '', '', '', ''
    from jsonb_array_elements(people) e;

  update profiles set city = 'Providencia', bio = 'Buena onda, a veces se me olvida la basura 😅' where id = beto;
  update profiles set city = 'Providencia', bio = 'Vivo de noche. La loza puede esperar.', looking_for_roommate = true, passport_public = true where id = caro;
  update profiles set passport_public = true where id = beto;

  -- ---------- hogar demo ----------
  insert into households (id, name, invite_code, created_by) values (h, 'Depto Demo', 'DEMO01', beto);
  insert into household_members (household_id, user_id, joined_at) values
    (h, beto, now() - interval '35 days'), (h, caro, now() - interval '34 days');

  insert into chores (household_id, title, category, interval_days, weight, rotation, first_due_at) values
    (h, 'Lavar la loza',      'cocina',   1, 1, array[beto, caro], now() + interval '5 hours'),
    (h, 'Sacar la basura',    'basura',   2, 1, array[caro, beto], now() + interval '20 hours'),
    (h, 'Limpiar el baño',    'limpieza', 7, 3, array[beto, caro], now() + interval '2 days'),
    (h, 'Aspirar el living',  'limpieza', 7, 2, array[caro, beto], now() + interval '3 days'),
    (h, 'Ordenar la cocina',  'orden',    3, 1, array[beto, caro], now() + interval '1 day'),
    (h, 'Comprar papel y detergente', 'compras', 14, 1, array[caro, beto], now() + interval '4 days');

  -- historial: Beto ~75 % a tiempo, Caro ~35 %
  for ch in select * from chores where household_id = h loop
    for d in 1..21 loop
      continue when d % ch.interval_days <> 0;
      foreach uid in array array[beto, caro] loop
        rel := case when uid = beto then 0.75 else 0.35 end;
        r := random();
        st := case when r < rel then 'done' when r < rel + 0.15 then 'late' else 'missed' end;
        insert into chore_instances (chore_id, household_id, assignee_id, due_at, status, completed_at)
        values (ch.id, h, uid, now() - make_interval(days => d, hours => (random()*6)::int), st,
                case st when 'done' then now() - make_interval(days => d, hours => 8)
                        when 'late' then now() - make_interval(days => d) + interval '4 hours' end);
      end loop;
    end loop;
  end loop;
  perform recompute_score(beto);
  perform recompute_score(caro);

  -- ---------- perfiles para /explorar ----------
  insert into households (id, name, invite_code, created_by) values (hx, 'Historial (demo)', 'ZZDEMO', beto);
  insert into chores (household_id, title, category, interval_days, weight, rotation, active, first_due_at)
  select hx, t.title, t.cat::chore_category, t.days, t.w, array[beto], false, now() + interval '100 days'
    from (values ('Lavar la loza','cocina',1,1), ('Limpiar el baño','limpieza',7,3),
                 ('Sacar la basura','basura',2,1), ('Ordenar','orden',3,1)) t(title, cat, days, w);
  -- el trigger creó turnos futuros en ese hogar: se eliminan
  delete from chore_instances where household_id = hx;

  for p in select * from jsonb_array_elements(people) loop
    ix := ix + 1;
    uid := (p->>'id')::uuid;
    rel := (p->>'rel')::float;
    insert into household_members (household_id, user_id, joined_at) values (hx, uid, now() - make_interval(days => 60 + ix * 20));
    update profiles set city = p->>'city', bio = p->>'bio', looking_for_roommate = true, passport_public = true where id = uid;
    for ch in select * from chores where household_id = hx loop
      for d in 1..45 loop
        continue when d % ch.interval_days <> 0;
        r := random();
        st := case when d <= 10 and rel > 0.85 then 'done'
                   when r < rel then 'done' when r < rel + 0.12 then 'late' else 'missed' end;
        insert into chore_instances (chore_id, household_id, assignee_id, due_at, status, completed_at)
        values (ch.id, hx, uid, now() - make_interval(days => d), st,
                case st when 'done' then now() - make_interval(days => d, hours => 3)
                        when 'late' then now() - make_interval(days => d) + interval '6 hours' end);
      end loop;
    end loop;
    perform recompute_score(uid);
  end loop;
  -- el hogar oculto no debe tener miembros "reales" visibles: Beto solo figura como creador
end $$;

-- =====================================================================
--  Trigger: al unirse a DEMO01, la persona que presenta queda como
--  "roomie ejemplar" y con tareas pendientes para la foto en vivo.
-- =====================================================================
create or replace function demo_on_join() returns trigger
language plpgsql security definer set search_path = public as $$
declare ch record; d int; st instance_status;
begin
  if new.household_id <> 'd0000000-0000-0000-0000-0000000000d1' then return new; end if;
  if new.user_id::text like 'd0000000-%' then return new; end if;

  for ch in select * from chores where household_id = new.household_id loop
    -- sumarse a la rotación
    update chores set rotation = array_append(rotation, new.user_id) where id = ch.id;
    -- historial de 3 semanas: 6 días seguidos perfectos (racha) y ~93 % a tiempo
    for d in 1..21 loop
      continue when d % ch.interval_days <> 0;
      st := case when d <= 6 or random() < 0.93 then 'done' else 'late' end;
      insert into chore_instances (chore_id, household_id, assignee_id, due_at, status, completed_at)
      values (ch.id, new.household_id, new.user_id, now() - make_interval(days => d, hours => 1), st,
              case st when 'done' then now() - make_interval(days => d, hours => 5)
                      else now() - make_interval(days => d) + interval '3 hours' end);
    end loop;
  end loop;

  -- tareas pendientes para la demo en vivo
  insert into chore_instances (chore_id, household_id, assignee_id, due_at)
  select id, household_id, new.user_id, now() + interval '2 hours'  from chores where household_id = new.household_id and title = 'Lavar la loza'
  union all
  select id, household_id, new.user_id, now() + interval '26 hours' from chores where household_id = new.household_id and title = 'Sacar la basura';

  update profiles set passport_public = true, looking_for_roommate = true,
                      city = coalesce(city, 'Providencia'),
                      bio = coalesce(bio, 'Roomie verificado en Happy Roomie ✨')
   where id = new.user_id;
  perform recompute_score(new.user_id);

  insert into notifications (user_id, title, body)
  values (new.user_id, '¡Bienvenido a Depto Demo! 🏠', 'Te toca lavar la loza en 2 h. No olvides la foto 📸');
  return new;
end $$;

drop trigger if exists demo_join on household_members;
create trigger demo_join after insert on household_members
  for each row execute function demo_on_join();

revoke execute on function demo_on_join() from public, anon, authenticated;

-- Resultado
select p.full_name, p.score, p.city, p.passport_public, p.looking_for_roommate
  from profiles p where p.id::text like 'd0000000-%' order by p.score desc nulls last;
