# 🏠 Happy Roomie

**Como la nota de Uber, pero para roomies.**
Repartan las tareas del depto, demuéstrenlo con una foto y construye un **Pasaporte Roomie** verificado que te llevas a tu próximo hogar.

🌐 **App en vivo:** https://happy-roomie-hackathon-supabase.vercel.app
🎯 **Landing:** https://happy-roomie-hackathon-supabase.vercel.app/inicio
🪪 **Pasaporte de ejemplo:** https://happy-roomie-hackathon-supabase.vercel.app/p/018eaa84

> Proyecto creado en una hackathon de 90 minutos · PWA mobile-first · **Next.js + Supabase + Vercel**

---

## 💡 La idea

Elegir roomie hoy es una apuesta a ciegas: un par de fotos, 20 minutos de conversación y un contrato por un año. Happy Roomie convierte la convivencia diaria en una **reputación verificable**:

1. 🎡 **La ruleta reparte** las tareas del hogar al azar y de forma pareja; después rotan solas.
2. 📸 **Hecho = foto.** Para cerrar una tarea hay que sacar una foto en la app. Aparece en el **muro del hogar**, donde los roomies aplauden… o reclaman 👎.
3. 🪪 **Pasaporte Roomie.** Cada tarea suma a una nota del 1 al 10, que puedes compartir con un QR cuando buscas depto.

**Modelo de negocio:** gratis para los hogares (generan la reputación) · premium en la búsqueda de roomie (perfil verificado y destacado) · B2B para corredoras, residencias y co-livings.

---

## 📱 Pantallas

| Ruta | Qué hace |
|---|---|
| `/inicio` | **Landing** del producto (a donde llega quien no tiene sesión) |
| `/login` | Entrar / crear cuenta |
| `/` | **Mis turnos**: lo que me toca; el botón 📸 *Hecho* abre la cámara |
| `/muro` | **Muro del hogar**: fotos de tareas, reacciones 👏🔥❤️ y reclamo 👎 |
| `/hogar` | Código de invitación, roomies con su nota y creación de tareas |
| `/ruleta` | **Ruleta** animada que sortea y reparte las tareas |
| `/p/[slug]` | **Pasaporte Roomie** público con QR (no requiere login) |
| `/explorar` | Buscar roomies por nota y comuna |
| `/perfil` | Datos, avatar, pasaporte público, recordatorios y notificaciones |

Se instala en el teléfono como app (PWA) con *Agregar a pantalla de inicio*.

---

## 🧱 Arquitectura

```
 Teléfono (PWA)  ──►  Vercel (Next.js, App Router)
                          │  @supabase/supabase-js (anon key + RLS)
                          ▼
                     Supabase
                     ├─ Auth ............ cuentas email + contraseña
                     ├─ Postgres ........ tablas + RLS + funciones (reglas de negocio)
                     ├─ Storage ......... evidence/ (privado) · avatars/ (público)
                     ├─ Realtime ........ muro, turnos y avisos en vivo
                     └─ pg_cron ......... cada 5 min: vencimientos, puntaje, recordatorios
```

**Las reglas viven en la base de datos**, no en el cliente, así que no se pueden saltar:

| Regla | Dónde |
|---|---|
| Turnos rotativos cada *X* días | `spawn_next_instance()` |
| Foto obligatoria para cerrar una tarea | `complete_instance()` revisa que la foto exista en Storage |
| Puntaje 1–10 (60 días, ponderado por esfuerzo): a tiempo = 1 · atrasada = 0,5 · no hecha o rechazada = 0 | `recompute_score()` |
| Margen de 12 h; después la tarea queda *no cumplida* | `process_overdue()` (cron) |
| Recordatorios configurables por usuario | `process_reminders()` (cron) → `notifications` (Realtime) |
| Ruleta pareja | `spin_roulette()` |
| Muro anti-trampa: si la mayoría de los otros roomies marca 👎 en 48 h, la tarea se rechaza | `react()` |
| Pasaporte público opcional | `get_passport()` (accesible sin login) |
| Nadie puede editar su propia nota | RLS + permisos por columna en `profiles` |

---

## 🗂️ Estructura

```
app/
  inicio/page.tsx          Landing
  login/page.tsx           Login / registro
  p/[slug]/page.tsx        Pasaporte público + QR
  (app)/                   Requiere sesión (AppShell + barra inferior)
    page.tsx               Mis turnos + cámara
    muro/ hogar/ ruleta/ explorar/ perfil/
components/
  AppShell.tsx             Sesión, hogar actual, avisos en tiempo real, onboarding
  ui.tsx                   Avatar, ScoreRing, Spinner, Empty
lib/
  supabase.ts  types.ts  format.ts  image.ts (comprime fotos antes de subir)
supabase/
  schema.sql               Esquema completo (tablas, RLS, funciones, storage, cron)
  demo_setup.sql           Datos de demo (hogar DEMO01, roomies y perfiles ficticios)
  seed_demo.sql            Alternativa: historial para un hogar con cuentas reales
public/                    Íconos y manifest de la PWA
```

---

## 🚀 Instalar desde cero

### 1. Supabase
1. Crear un proyecto en [supabase.com](https://supabase.com). Al crearlo, marcar **Grant API access to new tables automatically**.
2. **SQL Editor** → ejecutar [`supabase/schema.sql`](supabase/schema.sql).
   Si falla la línea de `pg_cron`, activar Cron en *Integrations → Cron* y volver a ejecutar.
3. **Authentication → Sign In / Providers** → desactivar **Confirm email** (para la demo).
4. **Project Settings → API Keys** → copiar la *Project URL* y la *anon key*.

### 2. Local
```bash
cp .env.example .env.local   # pegar URL y anon key
npm install
npm run dev                   # http://localhost:3000
```

### 3. Vercel
1. Importar el repo en [vercel.com/new](https://vercel.com/new).
2. Variables de entorno: `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
3. Deploy. Si el proyecto está conectado a GitHub, cada push a `main` se publica solo.
4. Para que el link sea público: *Settings → Deployment Protection* → desactivar *Vercel Authentication*.

---

## 🎤 Demo

### Preparación (una vez)
1. Ejecutar [`supabase/demo_setup.sql`](supabase/demo_setup.sql) en el SQL Editor *(en el proyecto en vivo ya está ejecutado)*. Crea:
   - Hogar **"Depto Demo"** con código fijo **`DEMO01`**, 6 tareas y 2 roomies ficticios: **Beto** (≈ 8.9) y **Caro** (≈ 4.5, la que nunca lava la loza 😬).
   - 5 perfiles públicos para Explorar: Valentina (≈ 9.9), Matías, Javiera, Tomás y Felipe (≈ 4.4).
   - Un trigger: **quien se une con `DEMO01`** recibe historial de roomie ejemplar, la tarea *"Lavar la loza" con vencimiento en 2 h* y un aviso de bienvenida.
   - Las cuentas ficticias **no tienen contraseña**: nadie puede iniciar sesión con ellas.
2. Quien presenta crea su cuenta en la app → **Unirme con código → `DEMO01`** → sube su foto de perfil.
3. Ensayar una vez completando 1–2 tareas con foto, para que el **Muro** tenga contenido.

### Guion (2 minutos)
1. **Problema** (15 s): *"¿Quién ha tenido un roomie que nunca lava la loza?"*
2. **Ruleta** 🎡: se reparten las tareas → *"Te toca: Lavar la loza"*.
3. **Foto en vivo** 📸 → aparece en el **Muro**, los demás aplauden y la nota sube ⭐.
4. **El giro**: *"Y cuando busques depto…"* → **Pasaporte Roomie** con QR para que el jurado lo escanee.
5. **Explorar**: Valentina 9.9 vs. Felipe 4.4, *¿con quién vivirías?*
6. **Negocio** (15 s): gratis para hogares, premium en la búsqueda, B2B para corredoras.

---

## 🛣️ Próximos pasos

- 🤖 IA que verifica que la foto realmente muestre la tarea hecha.
- 💘 Match de compatibilidad (horarios, mascotas, orden) en Explorar.
- 🔔 Notificaciones push y correo (Resend) además de los avisos en la app.
- 🏢 Panel para corredoras y co-livings.
