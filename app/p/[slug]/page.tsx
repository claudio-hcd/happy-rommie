"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Avatar, ScoreRing, Spinner } from "@/components/ui";
import { scoreTitle } from "@/lib/format";
import { supabase } from "@/lib/supabase";
import type { Passport } from "@/lib/types";

export default function PassportPage() {
  const { slug } = useParams<{ slug: string }>();
  const [p, setP] = useState<Passport | null | undefined>(undefined);
  const [url, setUrl] = useState("");

  useEffect(() => {
    setUrl(window.location.href);
    supabase.rpc("get_passport", { p_slug: slug }).then(({ data }) => setP((data as Passport) ?? null));
  }, [slug]);

  async function share() {
    try {
      if (navigator.share) await navigator.share({ title: `Pasaporte Roomie de ${p?.name}`, url });
      else await navigator.clipboard.writeText(url);
    } catch {}
  }

  if (p === undefined) return <Spinner />;

  if (p === null)
    return (
      <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center px-6 text-center">
        <div className="text-6xl">🔒</div>
        <h1 className="mt-4 h1">Pasaporte privado</h1>
        <p className="mt-2 font-semibold text-muted">Este roomie todavía no comparte su pasaporte.</p>
        <Link href="/" className="btn-primary mt-6">Ir a Happy Roomie</Link>
      </main>
    );

  const since = p.member_since ? new Date(p.member_since).toLocaleDateString("es-CL", { month: "short", year: "numeric" }) : "—";

  return (
    <main className="mx-auto min-h-dvh max-w-md px-4 py-6">
      <div className="relative overflow-hidden rounded-[32px] bg-gradient-to-br from-coral via-[#f43f5e] to-grape p-6 text-white shadow-2xl animate-pop">
        <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10" />
        <div className="pointer-events-none absolute -bottom-16 -left-10 h-48 w-48 rounded-full bg-white/10" />

        <div className="relative flex items-center justify-between text-[11px] font-black uppercase tracking-[0.25em] text-white/80">
          <span>🪪 Pasaporte Roomie</span>
          <span>Happy Roomie</span>
        </div>

        <div className="relative mt-6 flex items-center gap-4">
          <div className="rounded-full ring-4 ring-white/40">
            <Avatar name={p.name} url={p.avatar_url} size={76} />
          </div>
          <div className="min-w-0">
            <h1 className="truncate text-3xl font-black leading-tight">{p.name}</h1>
            {p.city && <div className="font-bold text-white/80">📍 {p.city}</div>}
            {p.looking_for_roommate && <span className="mt-1 inline-block rounded-full bg-white/20 px-2 py-0.5 text-xs font-extrabold">🔎 Busca roomie</span>}
          </div>
        </div>

        <div className="relative mt-6 flex items-center gap-5 rounded-3xl bg-white/15 p-4 backdrop-blur">
          <ScoreRing score={p.is_new ? null : p.score} size={104} stroke={9} dark />
          <div>
            <div className="text-xs font-black uppercase tracking-wider text-white/70">Roomie Score</div>
            <div className="text-xl font-black leading-tight">{scoreTitle(p.is_new ? null : p.score)}</div>
            <div className="mt-1 text-sm font-bold text-white/80">{p.tasks_total} tareas registradas</div>
          </div>
        </div>

        <div className="relative mt-4 grid grid-cols-3 gap-2 text-center">
          <Stat value={p.on_time_pct != null ? `${p.on_time_pct}%` : "—"} label="A tiempo" />
          <Stat value={`🔥 ${p.streak}`} label="Racha" />
          <Stat value={since} label="Desde" />
        </div>

        {p.badges.length > 0 && (
          <div className="relative mt-4 flex flex-wrap gap-2">
            {p.badges.map((b) => (
              <span key={b.id} className="rounded-full bg-white px-3 py-1 text-sm font-extrabold text-ink">
                {b.label}
              </span>
            ))}
          </div>
        )}

        {p.bio && <p className="relative mt-4 text-sm font-semibold text-white/90">“{p.bio}”</p>}

        <div className="relative mt-6 flex items-center gap-4 rounded-3xl bg-white p-3 text-ink">
          {url && <QRCodeSVG value={url} size={88} fgColor="#1f1b2e" />}
          <div className="text-sm font-bold">
            Escanea para ver este pasaporte verificado.
            <div className="mt-1 text-xs text-muted">Cada tarea está respaldada con foto 📸</div>
          </div>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3">
        <button onClick={share} className="btn-dark">📤 Compartir</button>
        <Link href="/" className="btn-primary">🏠 Happy Roomie</Link>
      </div>
    </main>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div className="rounded-2xl bg-white/15 px-2 py-3">
      <div className="text-lg font-black leading-none">{value}</div>
      <div className="mt-1 text-[10px] font-extrabold uppercase tracking-wider text-white/70">{label}</div>
    </div>
  );
}
