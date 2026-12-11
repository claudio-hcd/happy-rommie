import Link from "next/link";

export const metadata = {
  title: "Happy Roomie · Como la nota de Uber, pero para roomies",
  description: "Repartan las tareas del depto, demuéstrenlo con una foto y construye tu Pasaporte Roomie verificado.",
};

const FEATURES = [
  {
    emoji: "🎡",
    title: "La ruleta reparte",
    text: "Se acabaron las discusiones. Gira la ruleta y las tareas se reparten al azar y parejo entre todos. Después rotan solas.",
    color: "#7c3aed",
  },
  {
    emoji: "📸",
    title: "Hecho = foto",
    text: "Para marcar una tarea como lista hay que sacar una foto en la app. Aparece en el muro del hogar y tus roomies aplauden… o reclaman.",
    color: "#ff6b4a",
  },
  {
    emoji: "🪪",
    title: "Tu Pasaporte Roomie",
    text: "Cada tarea cumplida suma a tu nota del 1 al 10. Compártela con un QR cuando busques tu próximo depto.",
    color: "#14b8a6",
  },
];

const STEPS = [
  { n: "1", title: "Crea tu hogar", text: "Invita a tus roomies con un código de 6 letras." },
  { n: "2", title: "Define las tareas", text: "Loza diaria, baño semanal, basura cada 2 días… tú decides." },
  { n: "3", title: "Cumple y demuéstralo", text: "Recordatorios antes del plazo y foto al terminar." },
  { n: "4", title: "Gana reputación", text: "A tiempo suma 1, con atraso 0,5, sin hacer 0. Así de simple." },
];

export default function Landing() {
  return (
    <main className="overflow-hidden">
      {/* NAV */}
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
        <div className="flex items-center gap-2 text-xl font-black">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icon-192.png" alt="" className="h-9 w-9 rounded-xl" />
          Happy Roomie
        </div>
        <Link href="/login" className="btn-dark px-4 py-2 text-sm">
          Entrar
        </Link>
      </nav>

      {/* HERO */}
      <section className="relative mx-auto grid max-w-6xl items-center gap-12 px-5 pb-20 pt-8 md:grid-cols-2 md:pt-16">
        <div className="pointer-events-none absolute -left-32 -top-24 h-96 w-96 rounded-full bg-coral/25 blur-3xl" />
        <div className="pointer-events-none absolute -right-20 top-40 h-96 w-96 rounded-full bg-grape/20 blur-3xl" />

        <div className="relative">
          <span className="chip bg-white text-coral shadow-sm">🏆 Hecho en una hackathon de 90 min</span>
          <h1 className="mt-5 text-5xl font-black leading-[1.05] tracking-tight md:text-7xl">
            Como la nota de Uber,
            <br />
            pero para <span className="bg-gradient-to-r from-coral to-grape bg-clip-text text-transparent">roomies</span>.
          </h1>
          <p className="mt-6 max-w-md text-lg font-semibold text-muted">
            Repartan las tareas del depto, demuéstrenlo con una foto y construye una reputación que te llevas a tu próximo hogar.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/login" className="btn-primary px-6 py-4 text-lg">
              Crear mi hogar gratis →
            </Link>
            <a href="#como-funciona" className="btn-ghost px-6 py-4 text-lg">
              ¿Cómo funciona?
            </a>
          </div>
          <div className="mt-8 flex items-center gap-4 text-sm font-bold text-muted">
            <div className="flex -space-x-2">
              {["#ff6b4a", "#7c3aed", "#14b8a6", "#fbbf24"].map((c, i) => (
                <div key={c} className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-cream text-xs font-black text-white" style={{ background: c }}>
                  {["AN", "BE", "CA", "DI"][i]}
                </div>
              ))}
            </div>
            Ningún roomie que no lava la loza fue invitado.
          </div>
        </div>

        {/* PHONE MOCKUP */}
        <div className="relative mx-auto">
          <div className="absolute -left-14 top-16 z-20 animate-bounce rounded-2xl bg-white px-4 py-3 text-sm font-black shadow-xl [animation-duration:3s]">
            👏 Beto aplaudió tu foto
          </div>
          <div className="absolute -right-10 bottom-24 z-20 rounded-2xl bg-ink px-4 py-3 text-sm font-black text-white shadow-xl">
            🔥 Racha de 12 días
          </div>

          <div className="relative w-[300px] rotate-2 rounded-[48px] border-[10px] border-ink bg-cream p-3 shadow-2xl">
            <div className="mx-auto mb-3 h-5 w-24 rounded-full bg-ink" />
            <div className="rounded-[28px] bg-gradient-to-br from-coral via-[#f43f5e] to-grape p-5 text-white">
              <div className="text-[10px] font-black uppercase tracking-[0.25em] text-white/80">🪪 Pasaporte Roomie</div>
              <div className="mt-4 flex items-center gap-3">
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-white/25 text-xl font-black ring-4 ring-white/30">AN</div>
                <div>
                  <div className="text-xl font-black">Ana Rojas</div>
                  <div className="text-xs font-bold text-white/80">📍 Ñuñoa</div>
                </div>
              </div>
              <div className="mt-5 flex items-center gap-4 rounded-2xl bg-white/15 p-3">
                <div className="relative h-20 w-20">
                  <svg viewBox="0 0 80 80" className="-rotate-90">
                    <circle cx="40" cy="40" r="34" fill="none" stroke="rgba(255,255,255,.25)" strokeWidth="8" />
                    <circle cx="40" cy="40" r="34" fill="none" stroke="#fff" strokeWidth="8" strokeLinecap="round" strokeDasharray="213.6" strokeDashoffset="8.5" />
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center text-2xl font-black">9.6</div>
                </div>
                <div>
                  <div className="text-[10px] font-black uppercase tracking-wider text-white/70">Roomie Score</div>
                  <div className="font-black leading-tight">Roomie ejemplar 🏆</div>
                </div>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                {[["97%", "A tiempo"], ["🔥 12", "Racha"], ["84", "Tareas"]].map(([v, l]) => (
                  <div key={l} className="rounded-xl bg-white/15 py-2">
                    <div className="font-black">{v}</div>
                    <div className="text-[9px] font-extrabold uppercase text-white/70">{l}</div>
                  </div>
                ))}
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {["🍳 Chef de turno", "🎯 Cero fallas", "✨ Brillo total"].map((b) => (
                  <span key={b} className="rounded-full bg-white px-2 py-0.5 text-[11px] font-extrabold text-ink">
                    {b}
                  </span>
                ))}
              </div>
            </div>
            <div className="mt-3 space-y-2">
              <div className="card flex items-center gap-3 p-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-coral/15 text-xl">🍳</div>
                <div className="flex-1">
                  <div className="text-sm font-black">Lavar la loza</div>
                  <div className="text-[11px] font-bold text-emerald-600">Vence en 3 h</div>
                </div>
                <span className="rounded-xl bg-coral px-2 py-1 text-xs font-black text-white">📸 Hecho</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* PROBLEMA */}
      <section className="bg-ink py-20 text-white">
        <div className="mx-auto max-w-4xl px-5 text-center">
          <p className="text-sm font-black uppercase tracking-[0.3em] text-coral">El problema</p>
          <h2 className="mt-4 text-4xl font-black leading-tight md:text-5xl">
            Elegir roomie hoy es una apuesta a ciegas.
          </h2>
          <p className="mx-auto mt-5 max-w-2xl text-lg font-semibold text-white/70">
            Ves un par de fotos en un grupo de Facebook, conversas 20 minutos y firmas un contrato por un año. Nadie sabe si vas a lavar la loza… hasta que no la lavas.
          </p>
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {[
              ["🍽️", "La loza acumulada", "La pelea número uno de cualquier depto compartido."],
              ["🤷", "“Yo lo hice la semana pasada”", "Sin registro, todo es palabra contra palabra."],
              ["🎲", "Cero referencias", "No existe un historial de cómo fuiste como roomie."],
            ].map(([e, t, d]) => (
              <div key={t} className="rounded-3xl bg-white/5 p-6 text-left">
                <div className="text-4xl">{e}</div>
                <div className="mt-3 text-lg font-black">{t}</div>
                <div className="mt-1 text-sm font-semibold text-white/60">{d}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FEATURES */}
      <section className="mx-auto max-w-6xl px-5 py-20">
        <p className="text-center text-sm font-black uppercase tracking-[0.3em] text-coral">La solución</p>
        <h2 className="mt-3 text-center text-4xl font-black md:text-5xl">Convivir mejor, y que se note.</h2>
        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {FEATURES.map((f) => (
            <div key={f.title} className="card p-7 transition hover:-translate-y-1">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl text-4xl" style={{ background: f.color + "22" }}>
                {f.emoji}
              </div>
              <h3 className="mt-5 text-2xl font-black">{f.title}</h3>
              <p className="mt-2 font-semibold text-muted">{f.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* COMO FUNCIONA */}
      <section id="como-funciona" className="mx-auto max-w-6xl px-5 pb-20">
        <div className="rounded-[40px] bg-white p-8 shadow-sm md:p-14">
          <h2 className="text-4xl font-black">¿Cómo funciona?</h2>
          <div className="mt-10 grid gap-8 md:grid-cols-4">
            {STEPS.map((s) => (
              <div key={s.n}>
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-coral text-xl font-black text-white shadow-[0_4px_0_0_var(--color-coral-dark)]">
                  {s.n}
                </div>
                <div className="mt-4 text-lg font-black">{s.title}</div>
                <div className="mt-1 font-semibold text-muted">{s.text}</div>
              </div>
            ))}
          </div>
          <div className="mt-12 grid gap-4 rounded-3xl bg-cream p-6 md:grid-cols-3">
            {[
              ["✅ A tiempo", "+1 punto", "text-emerald-600"],
              ["⏰ Con atraso", "+0,5 puntos", "text-amber-600"],
              ["👎 Sin hacer o rechazada", "0 puntos", "text-red-500"],
            ].map(([a, b, c]) => (
              <div key={a} className="flex items-center justify-between rounded-2xl bg-white px-5 py-4">
                <span className="font-black">{a}</span>
                <span className={`font-black ${c}`}>{b}</span>
              </div>
            ))}
          </div>
          <p className="mt-4 text-center text-sm font-bold text-muted">
            Nota del 1 al 10 de los últimos 60 días, ponderada por el esfuerzo de cada tarea. Siempre puedes mejorar.
          </p>
        </div>
      </section>

      {/* NEGOCIO */}
      <section className="mx-auto max-w-6xl px-5 pb-20">
        <div className="grid gap-5 md:grid-cols-3">
          {[
            ["🏠", "Hogares", "Gratis", "Ruleta, recordatorios, muro y puntaje para todos los roomies."],
            ["🔎", "Buscar roomie", "Premium", "Perfil verificado y destacado, filtros por nota y compatibilidad."],
            ["🏢", "Corredoras y co-livings", "B2B", "Arrendatarios con historial comprobado y gestión de residencias."],
          ].map(([e, t, p, d]) => (
            <div key={t} className="card p-7">
              <div className="flex items-center justify-between">
                <span className="text-4xl">{e}</span>
                <span className="chip bg-ink text-white">{p}</span>
              </div>
              <div className="mt-4 text-xl font-black">{t}</div>
              <div className="mt-1 font-semibold text-muted">{d}</div>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="px-5 pb-20">
        <div className="relative mx-auto max-w-5xl overflow-hidden rounded-[40px] bg-gradient-to-br from-coral via-[#f43f5e] to-grape px-8 py-16 text-center text-white">
          <div className="pointer-events-none absolute -right-10 -top-10 h-52 w-52 rounded-full bg-white/10" />
          <div className="pointer-events-none absolute -bottom-20 -left-10 h-64 w-64 rounded-full bg-white/10" />
          <h2 className="relative text-4xl font-black md:text-6xl">Sé el roomie que todos quieren.</h2>
          <p className="relative mx-auto mt-4 max-w-xl text-lg font-bold text-white/85">
            Arma tu hogar en 30 segundos. Instálala en tu celular desde el navegador.
          </p>
          <Link href="/login" className="relative mt-8 inline-flex rounded-2xl bg-white px-8 py-4 text-lg font-black text-ink shadow-xl transition active:scale-95">
            Empezar gratis →
          </Link>
        </div>
      </section>

      <footer className="pb-10 text-center text-sm font-bold text-muted">
        Happy Roomie · Hecho con 🧡 en Santiago · Next.js + Supabase + Vercel
      </footer>
    </main>
  );
}
