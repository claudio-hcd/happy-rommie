"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useApp } from "@/components/AppShell";
import { Avatar, ScoreRing } from "@/components/ui";
import { CATEGORIES, freqLabel } from "@/lib/format";
import { supabase } from "@/lib/supabase";
import type { Category, Chore } from "@/lib/types";

const FREQS = [
  { days: 1, label: "Diaria" },
  { days: 2, label: "Cada 2 días" },
  { days: 7, label: "Semanal" },
];
const WEIGHTS = [
  { w: 1, label: "Liviana" },
  { w: 2, label: "Media" },
  { w: 3, label: "Pesada" },
];

function tomorrowAt20() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  d.setHours(20, 0, 0, 0);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T20:00`;
}

export default function HogarPage() {
  const { household, members, toast } = useApp();
  const [chores, setChores] = useState<Chore[]>([]);
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<Category>("limpieza");
  const [days, setDays] = useState(7);
  const [custom, setCustom] = useState(false);
  const [weight, setWeight] = useState(1);
  const [firstDue, setFirstDue] = useState(tomorrowAt20());
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!household) return;
    const { data } = await supabase.from("chores").select("*").eq("household_id", household.id).order("created_at");
    setChores((data ?? []) as Chore[]);
  }, [household]);

  useEffect(() => {
    load();
  }, [load]);

  async function share() {
    if (!household) return;
    const text = `Únete a "${household.name}" en Happy Roomie 🏠 Código: ${household.invite_code}\n${location.origin}`;
    try {
      if (navigator.share) await navigator.share({ title: "Happy Roomie", text });
      else {
        await navigator.clipboard.writeText(text);
        toast("📋 Invitación copiada");
      }
    } catch {}
  }

  async function addChore(e: React.FormEvent) {
    e.preventDefault();
    if (!household || !title.trim()) return;
    setBusy(true);
    const { error } = await supabase.from("chores").insert({
      household_id: household.id,
      title: title.trim(),
      category,
      interval_days: Math.max(1, days),
      weight,
      first_due_at: new Date(firstDue).toISOString(),
    });
    setBusy(false);
    if (error) return toast(error.message);
    toast(`✨ "${title.trim()}" agregada`);
    setTitle("");
    setOpen(false);
    load();
  }

  async function toggle(c: Chore) {
    const { error } = await supabase.from("chores").update({ active: !c.active }).eq("id", c.id);
    if (error) return toast(error.message);
    load();
  }

  if (!household) return null;

  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm font-extrabold text-muted">Tu hogar</p>
        <h1 className="h1">{household.name}</h1>
      </header>

      <button onClick={share} className="card flex w-full items-center justify-between bg-ink text-left text-white">
        <div>
          <div className="text-xs font-extrabold uppercase tracking-wider text-white/60">Código de invitación</div>
          <div className="text-3xl font-black tracking-[0.3em]">{household.invite_code}</div>
        </div>
        <span className="chip bg-white/15 text-white">📤 Invitar</span>
      </button>

      <section>
        <h2 className="mb-3 h2">Roomies ({members.length})</h2>
        <div className="card divide-y divide-ink/5 p-0">
          {members.map((m) => (
            <Link key={m.id} href={`/p/${m.passport_slug}`} className="flex items-center gap-3 px-4 py-3">
              <Avatar name={m.full_name} url={m.avatar_url} size={44} />
              <div className="flex-1 font-black">{m.full_name}</div>
              <ScoreRing score={m.score} size={44} stroke={5} />
            </Link>
          ))}
        </div>
      </section>

      <Link href="/ruleta" className="btn-primary w-full py-5 text-xl">
        🎡 Girar la ruleta de tareas
      </Link>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="h2">Tareas ({chores.length})</h2>
          <button className="chip bg-coral/10 text-coral" onClick={() => setOpen((o) => !o)}>
            {open ? "✕ Cerrar" : "＋ Nueva"}
          </button>
        </div>

        {open && (
          <form onSubmit={addChore} className="card mb-3 space-y-4 animate-pop">
            <div>
              <label className="label">¿Qué hay que hacer?</label>
              <input className="input" placeholder="Ej: Lavar la loza" value={title} onChange={(e) => setTitle(e.target.value)} required />
            </div>
            <div>
              <label className="label">Categoría</label>
              <div className="flex flex-wrap gap-2">
                {(Object.keys(CATEGORIES) as Category[]).map((k) => (
                  <button
                    type="button"
                    key={k}
                    onClick={() => setCategory(k)}
                    className={`chip ${category === k ? "bg-ink text-white" : "bg-ink/5"}`}
                  >
                    {CATEGORIES[k].emoji} {CATEGORIES[k].label}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="label">¿Cada cuánto?</label>
              <div className="flex flex-wrap items-center gap-2">
                {FREQS.map((f) => (
                  <button
                    type="button"
                    key={f.days}
                    onClick={() => {
                      setDays(f.days);
                      setCustom(false);
                    }}
                    className={`chip ${!custom && days === f.days ? "bg-ink text-white" : "bg-ink/5"}`}
                  >
                    {f.label}
                  </button>
                ))}
                <button type="button" onClick={() => setCustom(true)} className={`chip ${custom ? "bg-ink text-white" : "bg-ink/5"}`}>
                  Cada X días
                </button>
                {custom && (
                  <input
                    type="number"
                    min={1}
                    max={60}
                    className="input w-24 py-1.5"
                    value={days}
                    onChange={(e) => setDays(parseInt(e.target.value || "1", 10))}
                  />
                )}
              </div>
            </div>
            <div>
              <label className="label">Esfuerzo (pesa más en la nota)</label>
              <div className="flex gap-2">
                {WEIGHTS.map((w) => (
                  <button
                    type="button"
                    key={w.w}
                    onClick={() => setWeight(w.w)}
                    className={`chip flex-1 justify-center ${weight === w.w ? "bg-ink text-white" : "bg-ink/5"}`}
                  >
                    {"💪".repeat(w.w)} {w.label}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="label">Primer plazo</label>
              <input type="datetime-local" className="input" value={firstDue} onChange={(e) => setFirstDue(e.target.value)} required />
            </div>
            <button className="btn-primary w-full" disabled={busy}>
              Agregar tarea
            </button>
            <p className="text-center text-xs font-bold text-muted">Se turna entre todos los roomies. Usa la ruleta para sortear quién parte.</p>
          </form>
        )}

        <div className="space-y-2">
          {chores.map((c) => {
            const cat = CATEGORIES[c.category];
            return (
              <div key={c.id} className={`card flex items-center gap-3 py-3 ${c.active ? "" : "opacity-50"}`}>
                <div className="flex h-11 w-11 items-center justify-center rounded-xl text-2xl" style={{ background: cat.color + "22" }}>
                  {cat.emoji}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate font-black">{c.title}</div>
                  <div className="text-xs font-bold text-muted">
                    {freqLabel(c.interval_days)} · {"💪".repeat(c.weight)}
                  </div>
                </div>
                <button onClick={() => toggle(c)} className="chip bg-ink/5 text-xs">
                  {c.active ? "⏸ Pausar" : "▶️ Activar"}
                </button>
              </div>
            );
          })}
          {chores.length === 0 && !open && (
            <button onClick={() => setOpen(true)} className="card w-full py-8 text-center font-extrabold text-muted">
              ＋ Agrega la primera tarea (loza, basura, baño…)
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
