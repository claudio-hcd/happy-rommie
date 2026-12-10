-- =====================================================================
--  HAPPY ROOMIE · Esquema Supabase (pegar completo en SQL Editor > Run)
-- =====================================================================
--  Incluye: tablas, RLS, storage de fotos, rotación de tareas,
--  puntaje 1-10, recordatorios, cron cada 5 min y las 3 features demo:
--    ⭐ Pasaporte Roomie  → get_passport(slug)   (público vía QR)
--    ⭐ Muro del hogar    → vista household_wall + react(instance, kind)
--    ⭐ Ruleta            → spin_roulette(household_id)
-- =====================================================================

create extension if not exists pg_cron;   -- si falla: Dashboard > Integrations > Cron > Enable

-- ---------- Tipos ----------
create type chore_category  as enum ('limpieza','cocina','orden','basura','compras','otro');
create type instance_status as enum ('pending','done','late','missed','rejected');
create type reaction_kind   as enum ('clap','fire','heart','reject');   -- 👏 🔥 ❤️  👎 "no está limpio"

-- ---------- Tablas ----------
create table profiles (
  id                   uuid primary key references auth.users on delete cascade,
  full_name            text not null default '',
  avatar_url           text,
  bio                  text,
  city                 text,
  looking_for_roommate boolean not null default false,
  score                numeric(3,1),            -- null = sin historial aún
  passport_slug        text unique not null default lower(substr(md5(random()::text), 1, 8)),
  passport_public      boolean not null default false, -- el usuario decide compartir su pasaporte
  created_at           timestamptz not null default now()
);

create table households (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  invite_code text unique not null default upper(substr(md5(random()::text), 1, 6)),
  created_by  uuid references profiles(id),
  created_at  timestamptz not null default now()
);

create table household_members (
  household_id uuid references households on delete cascade,
  user_id      uuid references profiles   on delete cascade,
  joined_at    timestamptz not null default now(),
  primary key (household_id, user_id)
);

create table chores (
  id            uuid primary key default gen_random_uuid(),
  household_id  uuid not null references households on delete cascade,
  title         text not null,
  category      chore_category not null default 'otro',
  interval_days int  not null check (interval_days >= 1),        -- 1 = diaria, 7 = semanal, X = cada X días
  weight        int  not null default 1 check (weight between 1 and 3), -- tareas pesadas pesan más en el puntaje
  rotation      uuid[] check (array_length(rotation, 1) >= 1), -- orden de turnos; si no se envía = todos los miembros
  grace_hours   int  not null default 12,                         -- margen antes de contar como "no cumplida"
  first_due_at  timestamptz not null default now() + interval '1 day',
  active        boolean not null default true,
  created_at    timestamptz not null default now()
);

create table chore_instances (            -- cada "turno" concreto de una tarea
  id           uuid primary key default gen_random_uuid(),
  chore_id     uuid not null references chores on delete cascade,
  household_id uuid not null references households on delete cascade,
  assignee_id  uuid not null references profiles,
  due_at       timestamptz not null,
  status       instance_status not null default 'pending',
  completed_at timestamptz,
  photo_path   text,
  created_at   timestamptz not null default now()
);
create index on chore_instances (assignee_id, status);
create index on chore_instances (status, due_at);
create index on chore_instances (household_id, due_at);

create table reminders (                  -- recordatorios definibles por usuario
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null default auth.uid() references profiles on delete cascade,
  chore_id       uuid references chores on delete cascade,   -- null = aplica a todas mis tareas
  minutes_before int  not null check (minutes_before >= 0)
);

create table reactions (                 -- Muro del hogar
  instance_id  uuid not null references chore_instances on delete cascade,
  household_id uuid not null references households on delete cascade,
  user_id      uuid not null references profiles on delete cascade,
  kind         reaction_kind not null,
  created_at   timestamptz not null default now(),
  primary key (instance_id, user_id)       -- una reacción por persona (se puede cambiar)
);

create table notifications (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references profiles on delete cascade,
  instance_id uuid references chore_instances on delete cascade,
  reminder_id uuid references reminders on delete cascade,
  title       text not null,
  body        text,
  read        boolean not null default false,
  created_at  timestamptz not null default now(),
  unique (instance_id, reminder_id)       -- evita recordatorios duplicados
);

-- ---------- Helpers ----------
create function is_member(h uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from household_members where household_id = h and user_id = auth.uid());
$$;

-- Perfil + recordatorio por defecto (1 h antes) al registrarse
create function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)));
  insert into reminders (user_id, minutes_before) values (new.id, 60);
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function handle_new_user();

-- ---------- RPCs que llama la app ----------
create function create_household(p_name text) returns households
language plpgsql security definer set search_path = public as $$
declare h households;
begin
  insert into households (name, created_by) values (p_name, auth.uid()) returning * into h;
  insert into household_members (household_id, user_id) values (h.id, auth.uid());
  return h;
end $$;

create function join_household(p_code text) returns uuid
language plpgsql security definer set search_path = public as $$
declare h uuid;
begin
  select id into h from households where invite_code = upper(trim(p_code));
  if h is null then raise exception 'Código de invitación inválido'; end if;
  insert into household_members (household_id, user_id) values (h, auth.uid()) on conflict do nothing;
  return h;
end $$;

-- Puntaje 1-10: últimos 60 días, ponderado por peso de la tarea.
-- A tiempo = 1, atrasada (dentro del margen) = 0.5, no cumplida = 0.
create function recompute_score(p_user uuid) returns void
language plpgsql security definer set search_path = public as $$
declare s numeric;
begin
  select round(1 + 9 * sum(c.weight * case ci.status when 'done' then 1.0 when 'late' then 0.5 else 0 end)
                       / nullif(sum(c.weight), 0), 1)
    into s
    from chore_instances ci join chores c on c.id = ci.chore_id
   where ci.assignee_id = p_user
     and ci.status <> 'pending'
     and ci.due_at > now() - interval '60 days';
  update profiles set score = s where id = p_user;
end $$;

-- Crea el siguiente turno rotando al próximo integrante
create function spawn_next_instance(p_instance uuid) returns void
language plpgsql security definer set search_path = public as $$
declare i chore_instances; c chores; idx int; next_user uuid;
begin
  select * into i from chore_instances where id = p_instance;
  select * into c from chores where id = i.chore_id;
  if not c.active then return; end if;
  idx := coalesce(array_position(c.rotation, i.assignee_id), 0);
  next_user := c.rotation[idx % array_length(c.rotation, 1) + 1];
  insert into chore_instances (chore_id, household_id, assignee_id, due_at)
  values (c.id, c.household_id, next_user,
          greatest(i.due_at + make_interval(days => c.interval_days), now() + interval '2 hours'));
end $$;

-- Si la tarea se crea sin rotación, usa a todos los miembros del hogar
create function fill_rotation() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.rotation is null or array_length(new.rotation, 1) is null then
    select array_agg(user_id order by joined_at) into new.rotation
      from household_members where household_id = new.household_id;
  end if;
  return new;
end $$;
create trigger chores_fill_rotation before insert on chores
  for each row execute function fill_rotation();

-- Primer turno al crear la tarea
create function spawn_first_instance() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into chore_instances (chore_id, household_id, assignee_id, due_at)
  values (new.id, new.household_id, new.rotation[1], new.first_due_at);
  return new;
end $$;
create trigger chores_spawn after insert on chores
  for each row execute function spawn_first_instance();

-- Marcar como terminada: exige que la foto exista en Storage
-- Ruta esperada: evidence/{household_id}/{instance_id}-{timestamp}.jpg
create function complete_instance(p_instance uuid, p_photo_path text) returns instance_status
language plpgsql security definer set search_path = public as $$
declare i chore_instances; st instance_status;
begin
  select * into i from chore_instances where id = p_instance for update;
  if not found                  then raise exception 'Tarea no encontrada'; end if;
  if i.assignee_id <> auth.uid() then raise exception 'No es tu turno'; end if;
  if i.status <> 'pending'       then raise exception 'La tarea ya está cerrada'; end if;
  if not exists (select 1 from storage.objects
                  where bucket_id = 'evidence'
                    and name = p_photo_path
                    and name like i.household_id::text || '/' || i.id::text || '%') then
    raise exception 'Falta la foto de evidencia';
  end if;
  st := case when now() <= i.due_at then 'done' else 'late' end;
  update chore_instances set status = st, completed_at = now(), photo_path = p_photo_path where id = i.id;
  perform spawn_next_instance(i.id);
  perform recompute_score(i.assignee_id);
  return st;
end $$;

-- =====================================================================
--  ⭐ FEATURE 1 · RULETA: reparte las tareas del hogar al azar y parejo
--  Devuelve [{chore_id, title, category, assignee_id, assignee_name}]
--  → el front anima la ruleta y "aterriza" en el resultado del servidor.
-- =====================================================================
create function spin_roulette(p_household uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare members uuid[]; n int; k int := 0; ch record; rot uuid[]; result jsonb := '[]';
begin
  if not is_member(p_household) then raise exception 'No eres parte de este hogar'; end if;
  select array_agg(user_id order by random()) into members
    from household_members where household_id = p_household;
  n := array_length(members, 1);
  for ch in select * from chores where household_id = p_household and active order by random() loop
    rot := members[(k % n) + 1 : n] || members[1 : (k % n)];   -- reparto parejo: cada uno parte con ~igual cantidad
    update chores set rotation = rot where id = ch.id;
    update chore_instances set assignee_id = rot[1] where chore_id = ch.id and status = 'pending';
    result := result || jsonb_build_object(
      'chore_id', ch.id, 'title', ch.title, 'category', ch.category,
      'assignee_id', rot[1], 'assignee_name', (select full_name from profiles where id = rot[1]));
    k := k + 1;
  end loop;
  return result;
end $$;

-- =====================================================================
--  ⭐ FEATURE 2 · MURO DEL HOGAR: feed de fotos + reacciones
--  Si la mayoría de los OTROS roomies marca 👎 dentro de 48 h,
--  la tarea queda 'rejected' (cuenta como no cumplida en el puntaje).
-- =====================================================================
create function react(p_instance uuid, p_kind reaction_kind) returns jsonb
language plpgsql security definer set search_path = public as $$
declare i chore_instances; t text; others int; rejects int;
begin
  select * into i from chore_instances where id = p_instance for update;
  if not found or not is_member(i.household_id) then raise exception 'Tarea no encontrada'; end if;
  if i.status not in ('done', 'late') then raise exception 'Solo puedes reaccionar a tareas terminadas'; end if;
  if p_kind = 'reject' then
    if i.assignee_id = auth.uid() then raise exception 'No puedes reclamar tu propia tarea'; end if;
    if i.completed_at < now() - interval '48 hours' then raise exception 'Ya pasó el plazo para reclamar (48 h)'; end if;
  end if;

  insert into reactions (instance_id, household_id, user_id, kind)
  values (i.id, i.household_id, auth.uid(), p_kind)
  on conflict (instance_id, user_id) do update set kind = excluded.kind, created_at = now();

  if p_kind = 'reject' then
    select count(*) - 1 into others  from household_members where household_id = i.household_id;
    select count(*)     into rejects from reactions where instance_id = i.id and kind = 'reject';
    if rejects * 2 > others then
      update chore_instances set status = 'rejected' where id = i.id;
      perform recompute_score(i.assignee_id);
      select title into t from chores where id = i.chore_id;
      insert into notifications (user_id, instance_id, title, body)
      values (i.assignee_id, i.id, 'Tu tarea fue rechazada 👎',
              'Tus roomies dicen que "' || t || '" no quedó bien.');
    end if;
  end if;

  return (select coalesce(jsonb_object_agg(kind, n), '{}') from
           (select kind, count(*) n from reactions where instance_id = i.id group by kind) x);
end $$;

create view household_wall with (security_invoker = true) as
select ci.id as instance_id, ci.household_id, ci.status, ci.due_at, ci.completed_at, ci.photo_path,
       c.title, c.category,
       p.id as user_id, p.full_name, p.avatar_url,
       count(r.user_id) filter (where r.kind = 'clap')   as claps,
       count(r.user_id) filter (where r.kind = 'fire')   as fires,
       count(r.user_id) filter (where r.kind = 'heart')  as hearts,
       count(r.user_id) filter (where r.kind = 'reject') as rejects
  from chore_instances ci
  join chores   c on c.id = ci.chore_id
  join profiles p on p.id = ci.assignee_id
  left join reactions r on r.instance_id = ci.id
 where ci.photo_path is not null
 group by ci.id, c.id, p.id;
grant select on household_wall to authenticated;

-- =====================================================================
--  ⭐ FEATURE 3 · PASAPORTE ROOMIE: tarjeta pública (link / QR)
--  /p/{passport_slug} → funciona sin login si passport_public = true
-- =====================================================================
create function get_passport(p_slug text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare p profiles; st record; streak int; since timestamptz; badges jsonb[];
begin
  select * into p from profiles where passport_slug = p_slug;
  if not found or (not p.passport_public and p.id is distinct from auth.uid()) then return null; end if;

  select count(*) filter (where ci.status <> 'pending')                              as total,
         count(*) filter (where ci.status = 'done')                                  as on_time,
         count(*) filter (where ci.status = 'late')                                  as late,
         count(*) filter (where ci.status in ('missed', 'rejected'))                 as failed,
         count(*) filter (where ci.status in ('done','late') and c.category = 'cocina')   as cocina,
         count(*) filter (where ci.status in ('done','late') and c.category = 'limpieza') as limpieza,
         count(*) filter (where ci.status in ('done','late') and c.category = 'orden')    as orden,
         count(*) filter (where ci.status in ('done','late') and c.category = 'basura')   as basura
    into st
    from chore_instances ci join chores c on c.id = ci.chore_id
   where ci.assignee_id = p.id;

  -- racha = tareas seguidas a tiempo (desde la más reciente hacia atrás)
  with o as (select status, row_number() over (order by due_at desc) rn
               from chore_instances where assignee_id = p.id and status <> 'pending')
  select coalesce((select min(rn) - 1 from o where status <> 'done'), (select count(*) from o))
    into streak;

  select min(joined_at) into since from household_members where user_id = p.id;

  badges := array_remove(array[
    case when st.cocina   >= 5 then jsonb_build_object('id','chef',    'label','🍳 Chef de turno') end,
    case when st.limpieza >= 5 then jsonb_build_object('id','brillo',  'label','✨ Brillo total') end,
    case when st.orden    >= 5 then jsonb_build_object('id','orden',   'label','📦 Orden impecable') end,
    case when st.basura   >= 5 then jsonb_build_object('id','basura',  'label','🗑️ Héroe de la basura') end,
    case when streak      >= 7 then jsonb_build_object('id','racha',   'label','🔥 En racha') end,
    case when st.total >= 10 and st.failed = 0 then jsonb_build_object('id','cero', 'label','🎯 Cero fallas') end,
    case when st.total < 3     then jsonb_build_object('id','nuevo',   'label','🌱 Recién llegado') end
  ], null);

  return jsonb_build_object(
    'id', p.id, 'name', p.full_name, 'avatar_url', p.avatar_url, 'bio', p.bio, 'city', p.city,
    'looking_for_roommate', p.looking_for_roommate,
    'score', p.score, 'is_new', st.total < 3,
    'tasks_total', st.total, 'on_time', st.on_time, 'late', st.late, 'failed', st.failed,
    'on_time_pct', case when st.total > 0 then round(100.0 * st.on_time / st.total) end,
    'streak', streak, 'member_since', since,
    'badges', to_jsonb(badges));
end $$;
grant execute on function get_passport(text) to anon, authenticated;

-- ---------- Jobs (cron) ----------
create function process_overdue() returns void
language plpgsql security definer set search_path = public as $$
declare r record;
begin
  for r in
    update chore_instances ci set status = 'missed'
      from chores c
     where c.id = ci.chore_id
       and ci.status = 'pending'
       and now() > ci.due_at + make_interval(hours => c.grace_hours)
    returning ci.id, ci.assignee_id
  loop
    perform spawn_next_instance(r.id);
    perform recompute_score(r.assignee_id);
  end loop;
end $$;

create function process_reminders() returns void
language sql security definer set search_path = public as $$
  insert into notifications (user_id, instance_id, reminder_id, title, body)
  select ci.assignee_id, ci.id, r.id,
         'Te toca: ' || c.title,
         'Vence ' || to_char(ci.due_at at time zone 'America/Santiago', 'DD/MM HH24:MI')
    from chore_instances ci
    join chores c    on c.id = ci.chore_id
    join reminders r on r.user_id = ci.assignee_id and (r.chore_id is null or r.chore_id = ci.chore_id)
   where ci.status = 'pending'
     and now() >= ci.due_at - make_interval(mins => r.minutes_before)
     and now() <= ci.due_at + make_interval(hours => c.grace_hours)
  on conflict (instance_id, reminder_id) do nothing;
$$;

select cron.schedule('happy-roomie-tick', '*/5 * * * *',
  $$ select public.process_overdue(); select public.process_reminders(); $$);

-- Funciones internas: que el cliente no las pueda llamar
revoke execute on function recompute_score(uuid), spawn_next_instance(uuid),
                           process_overdue(), process_reminders()
  from public, anon, authenticated;

-- ---------- Vista pública para buscar roomies ----------
create view profile_stats as   -- para /explorar (filtrar passport_public y looking_for_roommate)
select p.id, p.full_name, p.avatar_url, p.bio, p.city, p.looking_for_roommate, p.score,
       count(ci.id) filter (where ci.status <> 'pending') as tasks_total,
       count(ci.id) filter (where ci.status = 'done')     as tasks_on_time,
       count(ci.id) filter (where ci.status = 'late')     as tasks_late,
       count(ci.id) filter (where ci.status in ('missed','rejected')) as tasks_missed,
       p.passport_slug, p.passport_public
  from profiles p
  left join chore_instances ci on ci.assignee_id = p.id
 group by p.id;
revoke all on profile_stats from anon;
grant select on profile_stats to authenticated;

-- ---------- RLS ----------
alter table profiles          enable row level security;
alter table households        enable row level security;
alter table household_members enable row level security;
alter table chores            enable row level security;
alter table chore_instances   enable row level security;
alter table reminders         enable row level security;
alter table notifications     enable row level security;
alter table reactions         enable row level security;

create policy "perfiles visibles" on profiles for select to authenticated using (true);
create policy "editar mi perfil"  on profiles for update to authenticated using (id = auth.uid());
revoke update on profiles from authenticated;   -- el puntaje NO es editable por el usuario
grant  update (full_name, avatar_url, bio, city, looking_for_roommate, passport_public) on profiles to authenticated;

create policy "ver mis hogares"     on households for select to authenticated using (is_member(id));
create policy "renombrar mi hogar"  on households for update to authenticated using (is_member(id));

create policy "ver miembros"        on household_members for select to authenticated using (is_member(household_id));
create policy "salir del hogar"     on household_members for delete to authenticated using (user_id = auth.uid());

create policy "tareas del hogar"    on chores for all to authenticated
  using (is_member(household_id)) with check (is_member(household_id));

create policy "turnos del hogar"    on chore_instances for select to authenticated using (is_member(household_id));

create policy "mis recordatorios"   on reminders for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "reacciones del hogar" on reactions for select to authenticated using (is_member(household_id));

create policy "mis notificaciones"  on notifications for select to authenticated using (user_id = auth.uid());
create policy "marcar leída"        on notifications for update to authenticated using (user_id = auth.uid());

-- Realtime para mostrar recordatorios al instante en la app
alter publication supabase_realtime add table notifications, chore_instances, reactions;

-- ---------- Storage (fotos de evidencia) ----------
insert into storage.buckets (id, name, public) values ('evidence', 'evidence', false)
  on conflict (id) do nothing;

create policy "subir evidencia a mi hogar" on storage.objects for insert to authenticated
  with check (bucket_id = 'evidence' and is_member(((storage.foldername(name))[1])::uuid));
create policy "ver evidencia de mi hogar" on storage.objects for select to authenticated
  using (bucket_id = 'evidence' and is_member(((storage.foldername(name))[1])::uuid));

-- ---------- Storage (avatares para el Pasaporte, públicos) ----------
-- Ruta: avatars/{user_id}/avatar.jpg
insert into storage.buckets (id, name, public) values ('avatars', 'avatars', true)
  on conflict (id) do nothing;

create policy "subir mi avatar" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "cambiar mi avatar" on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "leer mi avatar" on storage.objects for select to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
