"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useApp } from "@/components/AppShell";
import { Avatar, Empty, ScoreRing, Spinner } from "@/components/ui";
import { CATEGORIES, dueLabel, freqLabel, scoreTitle } from "@/lib/format";
import { compressImage } from "@/lib/image";
import { supabase } from "@/lib/supabase";
import type { Instance } from "@/lib/types";

export default function TurnosPage() {
  const { uid, profile, household, members, refresh, toast } = useApp();
  const [items, setItems] = useState<Instance[] | null>(null);
  const [uploading, setUploading] = useState<string | null>(null);
  const [burst, setBurst] = useState(0);
  const fileRef = useRef<HTMLInputElement>(null);
  const target = useRef<Instance | null>(null);

  const load = useCallback(async () => {
    if (!household) return;
    const { data, error } = await supabase
      .from("chore_instances")
      .select("*, chores(title, category, weight, interval_days)")
      .eq("household_id", household.id)
      .eq("status", "pending")
      .order("due_at");
    if (error) toast(error.message);
    setItems((data ?? []) as Instance[]);
  }, [household, toast]);

  useEffect(() => {
    load();
    if (!household) return;
    const ch = supabase
      .channel(`turnos-${household.id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "chore_instances", filter: `household_id=eq.${household.id}` }, () => load())
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [household, load]);

  function pickPhoto(inst: Instance) {
    target.current = inst;
    fileRef.current?.click();
  }

  async function onPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    const inst = target.current;
    e.target.value = "";
    if (!file || !inst) return;
    setUploading(inst.id);
    try {
      const blob = await compressImage(file);
      const path = `${inst.household_id}/${inst.id}-${Date.now()}.jpg`;
      const up = await supabase.storage.from("evidence").upload(path, blob, { contentType: "image/jpeg" });
      if (up.error) throw up.error;
      const { data: status, error } = await supabase.rpc("complete_instance", { p_instance: inst.id, p_photo_path: path });
      if (error) throw error;
      setBurst((b) => b + 1);
      toast(status === "done" ? "🎉 ¡Tarea lista a tiempo! Tu nota sube" : "⏰ Lista, pero con atraso (cuenta la mitad)");
      await Promise.all([load(), refresh()]);
    } catch (err: any) {
      toast(err?.message ?? "No se pudo subir la foto");
    } finally {
      setUploading(null);
    }
  }

  const mine = (items ?? []).filter((i) => i.assignee_id === uid);
  const others = (items ?? []).filter((i) => i.assignee_id !== uid);
  const memberById = Object.fromEntries(members.map((m) => [m.id, m]));
  const firstName = profile?.full_name?.split(" ")[0] ?? "";

  return (
    <div className="space-y-6">
      <input ref={fileRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={onPhoto} />

      <header className="flex items-center justify-between">
        <div>
          <p className="text-sm font-extrabold text-muted">🏠 {household?.name}</p>
          <h1 className="h1">Hola, {firstName} 👋</h1>
          <p className="text-sm font-bold text-muted">{scoreTitle(profile?.score)}</p>
        </div>
        <Link href={profile ? `/p/${profile.passport_slug}` : "/perfil"} className="relative">
          <ScoreRing score={profile?.score} size={72} />
          {burst > 0 && (
            <span key={burst} className="pointer-events-none absolute -top-2 left-1/2 -translate-x-1/2 animate-float-up text-3xl">
              ⭐
            </span>
          )}
        </Link>
      </header>

      <section>
        <h2 className="mb-3 h2">Te toca 🫵</h2>
        {items === null ? (
          <Spinner />
        ) : mine.length === 0 ? (
          <Empty emoji="😎" title="¡Nada pendiente!" text="Disfruta, o anda a la ruleta a repartir más tareas." />
        ) : (
          <div className="space-y-3">
            {mine.map((i) => {
              const cat = CATEGORIES[i.chores.category];
              const due = dueLabel(i.due_at);
              return (
                <div key={i.id} className="card flex items-center gap-3 animate-pop">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-3xl" style={{ background: cat.color + "22" }}>
                    {cat.emoji}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-lg font-black">{i.chores.title}</div>
                    <div className="flex flex-wrap items-center gap-1.5 text-xs font-extrabold">
                      <span
                        className={`rounded-full px-2 py-0.5 ${
                          due.tone === "late" ? "bg-red-100 text-red-600" : due.tone === "soon" ? "bg-amber-100 text-amber-700" : "bg-emerald-100 text-emerald-700"
                        }`}
                      >
                        {due.text}
                      </span>
                      <span className="text-muted">{freqLabel(i.chores.interval_days)}</span>
                    </div>
                  </div>
                  <button className="btn-primary shrink-0 px-3" disabled={uploading === i.id} onClick={() => pickPhoto(i)}>
                    {uploading === i.id ? "⏳" : "📸 Hecho"}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {others.length > 0 && (
        <section>
          <h2 className="mb-3 h2">En la casa 🏠</h2>
          <div className="card divide-y divide-ink/5 p-0">
            {others.map((i) => {
              const m = memberById[i.assignee_id];
              const due = dueLabel(i.due_at);
              return (
                <div key={i.id} className="flex items-center gap-3 px-4 py-3">
                  <Avatar name={m?.full_name ?? "?"} url={m?.avatar_url} size={36} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-extrabold">
                      {CATEGORIES[i.chores.category].emoji} {i.chores.title}
                    </div>
                    <div className="text-xs font-bold text-muted">{m?.full_name ?? "Roomie"}</div>
                  </div>
                  <span className={`text-xs font-extrabold ${due.tone === "late" ? "text-red-500" : "text-muted"}`}>{due.text}</span>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
