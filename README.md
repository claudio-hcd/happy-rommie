# 🏠 Happy Roomie

**Como la nota de Uber, pero para roomies.**
Dividan las tareas del depto, demuéstrenlo con una foto y construyan un **Pasaporte Roomie** verificado para su próxima búsqueda de depto.

PWA mobile-first · Next.js + Tailwind · Supabase (Auth, Postgres, Storage, Realtime, Cron) · Vercel

---

## 🚀 Puesta en marcha (10 min)

### 1. Supabase
1. Crear un proyecto en [supabase.com](https://supabase.com).
2. **SQL Editor** → pegar y ejecutar [`supabase/schema.sql`](supabase/schema.sql).
   Si falla la primera línea (`pg_cron`), activar Cron en *Integrations → Cron* y volver a correr.
3. **Authentication → Sign In / Providers → Email** → desactivar **Confirm email** (para la demo).
4. **Project Settings → API** → copiar *Project URL* y *anon / publishable key*.

### 2. Local
```bash
cp .env.example .env.local   # pegar URL y key
npm install
npm run dev                   # http://localhost:3000
```

### 3. Vercel
1. [vercel.com/new](https://vercel.com/new) → Import `happy-rommie`.
2. Environment Variables: `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
3. Deploy. Cada push a `main` se publica solo.

### 4. Datos de demo
1. Crear 3 cuentas en la app, crear un hogar y unirse con el código.
2. En [`supabase/seed_demo.sql`](supabase/seed_demo.sql) cambiar el nombre del hogar y ejecutarlo.
   → 3 semanas de historial: un roomie ejemplar, uno promedio y uno desastre.

---

## 📱 Pantallas

| Ruta | Qué hace |
|---|---|
| `/login` | Entrar / crear cuenta |
| `/` | **Mis turnos** – lo que me toca, botón 📸 *Hecho* abre la cámara |
| `/muro` | **Muro del hogar** – fotos de tareas, reacciones 👏🔥❤️, reclamo 👎 |
| `/hogar` | Código de invitación, roomies con su nota, crear tareas |
| `/ruleta` | **Ruleta** – sortea y reparte las tareas con animación |
| `/p/[slug]` | **Pasaporte Roomie** – público, con QR (no requiere login) |
| `/explorar` | Buscar roomies por nota y comuna |
| `/perfil` | Datos, avatar, pasaporte público, recordatorios |

## 🧠 Reglas del negocio (en la base de datos)

- **Turnos rotativos**: cada tarea se repite cada *X* días y rota entre los roomies.
- **Foto obligatoria**: `complete_instance` rechaza si la foto no existe en Storage.
- **Puntaje 1–10** (últimos 60 días, ponderado por esfuerzo): a tiempo = 1 · atrasada = 0,5 · no hecha o rechazada = 0.
- **Margen**: 12 h después del plazo la tarea pasa a *no cumplida* (cron cada 5 min).
- **Muro anti-trampa**: si la mayoría de los otros roomies marca 👎 en 48 h, la tarea queda rechazada.
- **Recordatorios**: el cron crea notificaciones que llegan en tiempo real a la app.

## 🎤 Demo en 2 minutos

1. *"¿Quién ha tenido un roomie que nunca lava la loza?"*
2. Girar la **ruleta** → a alguien le toca la loza.
3. Sacar la **foto en vivo** → aparece en el **muro**, los demás aplauden, la nota sube ⭐.
4. *"Y cuando busques depto…"* → **Pasaporte Roomie** con QR para que el jurado lo escanee.
5. Negocio: gratis para hogares, se cobra en la búsqueda (perfiles verificados) y a corredoras.
