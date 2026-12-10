"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useApp } from "@/components/AppShell";
import { Avatar, Empty, ScoreRing, Spinner } from "@/components/ui";
import { scoreTitle } from "@/lib/format";
import { supabase } from "@/lib/supabase";

type Row = {
  id: string;
  full_name: string;
  avatar_url: string | null;
  bio: string | null;
  city: string | null;
  score: number | null;
  tasks_total: number;
  tasks_on_time: number;
  passport_slug: string;
};

export default function ExplorarPage() {
  const { profile, uid } = useApp();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [q, setQ] = useState("");
  const [minScore, setMinScore] = useState(0);

  useEffect(() => {
    supabase
      .from("profile_stats")
      .select("*")
      .eq("passport_public", true)
      .eq("looking_for_roommate", true)
      .order("score", { ascending: false, nullsFirst: false })
      .then(({ data }) => setRows((data ?? []) as Row[]));
  }, []);

  const filtered = useMemo(() => {
    const t = q.trim().toLowerCase();
    return (rows ?? []).filter(
      (r) =>
        (r.score ?? 0) >= minScore &&
        (!t || r.full_name.toLowerCase().includes(t) || (r.city ?? "").toLowerCase().includes(t))
    );
  }, [rows, q, minScore]);

  const visible = profile?.passport_public && profile?.looking_for_roommate;

  return (
    <div className="space-y-5">
      <header>
        <h1 className="h1">Explorar 🔎</h1>
        <p className="font-semibold text-muted">Roomies con historial verificado.</p>
      </header>

      {!visible && (
        <Link href="/perfil" className="card flex items-center gap-3 border-2 border-dashed border-coral/40 bg-coral/5">
          <span className="text-3xl">🪪</span>
          <div className="text-sm font-bold">
            ¿Buscas depto? <span className="text-coral">Activa tu pasaporte</span> en Perfil para aparecer aquí.
          </div>
        </Link>
      )}

      <div className="space-y-2">
        <input className="input" placeholder="Buscar por nombre o comuna…" value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="flex gap-2">
          {[0, 7, 8, 9].map((s) => (
            <button key={s} onClick={() => setMinScore(s)} className={`chip flex-1 justify-center ${minScore === s ? "bg-ink text-white" : "bg-white"}`}>
              {s === 0 ? "Todos" : `${s}+ ⭐`}
            </button>
          ))}
        </div>
      </div>

      {rows === null ? (
        <Spinner />
      ) : filtered.length === 0 ? (
        <Empty emoji="🏜️" title="Nadie por aquí" text="Prueba con otro filtro." />
      ) : (
        <div className="space-y-3">
          {filtered.map((r, i) => (
            <Link key={r.id} href={`/p/${r.passport_slug}`} className="card flex items-center gap-3 animate-pop" style={{ animationDelay: `${i * 40}ms` }}>
              <Avatar name={r.full_name} url={r.avatar_url} size={52} />
              <div className="min-w-0 flex-1">
                <div className="truncate text-lg font-black">
                  {r.full_name} {r.id === uid && <span className="text-xs text-muted">(tú)</span>}
                </div>
                <div className="truncate text-xs font-bold text-muted">
                  {r.city ? `📍 ${r.city} · ` : ""}
                  {r.tasks_total > 0 ? `${Math.round((100 * r.tasks_on_time) / r.tasks_total)}% a tiempo` : "Nuevo"}
                </div>
                <div className="text-xs font-extrabold">{scoreTitle(r.tasks_total < 3 ? null : r.score)}</div>
              </div>
              <ScoreRing score={r.tasks_total < 3 ? null : r.score} size={54} stroke={6} />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
