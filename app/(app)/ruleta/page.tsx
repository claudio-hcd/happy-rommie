"use client";

import Link from "next/link";
import { useState } from "react";
import { useApp } from "@/components/AppShell";
import { Avatar } from "@/components/ui";
import { CATEGORIES, colorFor } from "@/lib/format";
import { supabase } from "@/lib/supabase";
import type { RouletteResult } from "@/lib/types";

const SPIN_MS = 2600;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function RuletaPage() {
  const { household, members, toast } = useApp();
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [current, setCurrent] = useState<RouletteResult | null>(null);
  const [revealed, setRevealed] = useState<RouletteResult[]>([]);
  const [done, setDone] = useState(false);

  const n = Math.max(members.length, 1);
  const seg = 360 / n;
  const size = 300;
  const r = size / 2;

  function slicePath(i: number) {
    if (n === 1) return `M ${r} ${r} m -${r} 0 a ${r} ${r} 0 1 0 ${2 * r} 0 a ${r} ${r} 0 1 0 -${2 * r} 0`;
    const a0 = ((i * seg - 90) * Math.PI) / 180;
    const a1 = (((i + 1) * seg - 90) * Math.PI) / 180;
    const large = seg > 180 ? 1 : 0;
    return `M ${r} ${r} L ${r + r * Math.cos(a0)} ${r + r * Math.sin(a0)} A ${r} ${r} 0 ${large} 1 ${r + r * Math.cos(a1)} ${r + r * Math.sin(a1)} Z`;
  }

  async function spin() {
    if (!household || spinning) return;
    setSpinning(true);
    setDone(false);
    setRevealed([]);
    const { data, error } = await supabase.rpc("spin_roulette", { p_household: household.id });
    if (error) {
      toast(error.message);
      setSpinning(false);
      return;
    }
    const results = (data ?? []) as RouletteResult[];
    if (results.length === 0) {
      toast("Primero agrega tareas en Hogar 🏠");
      setSpinning(false);
      return;
    }

    let rot = rotation;
    for (const res of results) {
      setCurrent(res);
      const idx = Math.max(0, members.findIndex((m) => m.id === res.assignee_id));
      const center = idx * seg + seg / 2;
      const jitter = (Math.random() - 0.5) * seg * 0.5;
      // girar a la derecha hasta que el centro del trozo quede bajo la flecha (arriba)
      rot = rot - (rot % 360) + 360 * 5 + (360 - center) + jitter;
      setRotation(rot);
      await sleep(SPIN_MS + 250);
      setRevealed((prev) => [...prev, res]);
      await sleep(500);
    }
    setCurrent(null);
    setSpinning(false);
    setDone(true);
    toast("🎉 ¡Tareas repartidas!");
  }

  return (
    <div className="space-y-6">
      <header className="flex items-center gap-3">
        <Link href="/hogar" className="chip bg-ink/5">←</Link>
        <div>
          <h1 className="h1">Ruleta 🎡</h1>
          <p className="text-sm font-semibold text-muted">El azar decide quién parte con cada tarea.</p>
        </div>
      </header>

      <div className="h-14 text-center">
        {current ? (
          <div key={current.chore_id} className="animate-pop">
            <div className="text-xs font-extrabold uppercase tracking-wider text-muted">Sorteando</div>
            <div className="text-2xl font-black">
              {CATEGORIES[current.category].emoji} {current.title}
            </div>
          </div>
        ) : done ? (
          <div className="animate-pop text-2xl font-black">¡Listo! 🎉</div>
        ) : null}
      </div>

      <div className="relative mx-auto" style={{ width: size, height: size }}>
        {/* flecha */}
        <div className="absolute -top-3 left-1/2 z-10 -translate-x-1/2 text-4xl drop-shadow">🔻</div>
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="rounded-full shadow-2xl"
          style={{ transform: `rotate(${rotation}deg)`, transition: `transform ${SPIN_MS}ms cubic-bezier(0.15, 0.85, 0.25, 1)` }}
        >
          {members.map((m, i) => {
            const mid = ((i * seg + seg / 2 - 90) * Math.PI) / 180;
            const tx = r + r * 0.62 * Math.cos(mid);
            const ty = r + r * 0.62 * Math.sin(mid);
            return (
              <g key={m.id}>
                <path d={slicePath(i)} fill={colorFor(m.id)} stroke="#fff" strokeWidth={4} />
                <text
                  x={tx}
                  y={ty}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fill="#fff"
                  fontWeight={900}
                  fontSize={n > 4 ? 15 : 20}
                  transform={`rotate(${i * seg + seg / 2}, ${tx}, ${ty})`}
                >
                  {m.full_name.split(" ")[0]}
                </text>
              </g>
            );
          })}
          <circle cx={r} cy={r} r={28} fill="#fff" />
          <text x={r} y={r} textAnchor="middle" dominantBaseline="central" fontSize={26}>
            🏠
          </text>
        </svg>
      </div>

      <button className="btn-primary w-full py-5 text-xl" disabled={spinning} onClick={spin}>
        {spinning ? "Girando…" : revealed.length ? "🔁 Girar de nuevo" : "🎡 ¡Girar!"}
      </button>

      {revealed.length > 0 && (
        <div className="card divide-y divide-ink/5 p-0">
          {revealed.map((res) => {
            const m = members.find((x) => x.id === res.assignee_id);
            return (
              <div key={res.chore_id} className="flex animate-pop items-center gap-3 px-4 py-3">
                <span className="text-2xl">{CATEGORIES[res.category].emoji}</span>
                <div className="flex-1 font-black">{res.title}</div>
                <Avatar name={res.assignee_name} url={m?.avatar_url} size={32} />
                <span className="font-extrabold">{res.assignee_name.split(" ")[0]}</span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
