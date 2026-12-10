"use client";

import { useCallback, useEffect, useState } from "react";
import { useApp } from "@/components/AppShell";
import { Avatar, Empty, Spinner } from "@/components/ui";
import { CATEGORIES, timeAgo } from "@/lib/format";
import { supabase } from "@/lib/supabase";
import type { ReactionKind, WallItem } from "@/lib/types";

const REACTIONS: { kind: Exclude<ReactionKind, "reject">; emoji: string; key: "claps" | "fires" | "hearts" }[] = [
  { kind: "clap", emoji: "👏", key: "claps" },
  { kind: "fire", emoji: "🔥", key: "fires" },
  { kind: "heart", emoji: "❤️", key: "hearts" },
];

const STATUS_BADGE: Record<string, { text: string; cls: string }> = {
  done: { text: "✅ A tiempo", cls: "bg-emerald-100 text-emerald-700" },
  late: { text: "⏰ Con atraso", cls: "bg-amber-100 text-amber-700" },
  rejected: { text: "👎 Rechazada", cls: "bg-red-100 text-red-600" },
};

export default function MuroPage() {
  const { uid, household, toast, refresh } = useApp();
  const [items, setItems] = useState<WallItem[] | null>(null);
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [mine, setMine] = useState<Record<string, ReactionKind>>({});
  const [pop, setPop] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!household) return;
    const { data, error } = await supabase
      .from("household_wall")
      .select("*")
      .eq("household_id", household.id)
      .order("completed_at", { ascending: false })
      .limit(30);
    if (error) return toast(error.message);
    const list = (data ?? []) as WallItem[];
    setItems(list);
    if (list.length === 0) return;

    const [signed, reacts] = await Promise.all([
      supabase.storage.from("evidence").createSignedUrls(list.map((i) => i.photo_path), 3600),
      supabase.from("reactions").select("instance_id, kind").eq("user_id", uid).in("instance_id", list.map((i) => i.instance_id)),
    ]);
    const u: Record<string, string> = {};
    (signed.data ?? []).forEach((s) => {
      if (s.path && s.signedUrl) u[s.path] = s.signedUrl;
    });
    setUrls(u);
    const r: Record<string, ReactionKind> = {};
    (reacts.data ?? []).forEach((x: any) => (r[x.instance_id] = x.kind));
    setMine(r);
  }, [household, uid, toast]);

  useEffect(() => {
    load();
    if (!household) return;
    const ch = supabase
      .channel(`muro-${household.id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "reactions", filter: `household_id=eq.${household.id}` }, () => load())
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "chore_instances", filter: `household_id=eq.${household.id}` }, () => load())
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [household, load]);

  async function react(item: WallItem, kind: ReactionKind) {
    if (kind === "reject" && !confirm(`¿Seguro que "${item.title}" no quedó bien? Si la mayoría opina igual, se rechaza.`)) return;
    setPop(item.instance_id + kind);
    setMine((m) => ({ ...m, [item.instance_id]: kind }));
    const { error } = await supabase.rpc("react", { p_instance: item.instance_id, p_kind: kind });
    if (error) toast(error.message);
    await load();
    if (kind === "reject") refresh();
    setTimeout(() => setPop(null), 400);
  }

  return (
    <div className="space-y-5">
      <header>
        <h1 className="h1">Muro 📸</h1>
        <p className="font-semibold text-muted">Las pruebas de la casa. Aplaude o reclama.</p>
      </header>

      {items === null ? (
        <Spinner />
      ) : items.length === 0 ? (
        <Empty emoji="📷" title="Aún no hay fotos" text="Cuando alguien termine una tarea, su foto aparece aquí." />
      ) : (
        items.map((it) => {
          const cat = CATEGORIES[it.category];
          const badge = STATUS_BADGE[it.status];
          const isMine = it.user_id === uid;
          const myKind = mine[it.instance_id];
          const canReject = !isMine && it.status !== "rejected" && Date.now() - new Date(it.completed_at).getTime() < 48 * 3600 * 1000;
          return (
            <article key={it.instance_id} className="card overflow-hidden p-0">
              <div className="flex items-center gap-3 px-4 py-3">
                <Avatar name={it.full_name} url={it.avatar_url} size={40} />
                <div className="min-w-0 flex-1">
                  <div className="truncate font-black">
                    {isMine ? "Tú" : it.full_name.split(" ")[0]} · {cat.emoji} {it.title}
                  </div>
                  <div className="text-xs font-bold text-muted">{timeAgo(it.completed_at)}</div>
                </div>
                {badge && <span className={`chip text-xs ${badge.cls}`}>{badge.text}</span>}
              </div>

              <div className="relative aspect-square bg-ink/5">
                {urls[it.photo_path] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={urls[it.photo_path]} alt={it.title} className={`h-full w-full object-cover ${it.status === "rejected" ? "grayscale" : ""}`} />
                ) : (
                  <div className="flex h-full items-center justify-center text-5xl">{cat.emoji}</div>
                )}
                {it.status === "rejected" && (
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="-rotate-12 rounded-xl border-4 border-red-500 bg-white/90 px-4 py-2 text-2xl font-black text-red-500">NO ESTÁ LIMPIO</span>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2 px-3 py-3">
                {REACTIONS.map((r) => (
                  <button
                    key={r.kind}
                    onClick={() => react(it, r.kind)}
                    disabled={it.status === "rejected"}
                    className={`chip ${myKind === r.kind ? "bg-coral text-white" : "bg-ink/5"} ${pop === it.instance_id + r.kind ? "animate-pop" : ""}`}
                  >
                    <span className="text-lg">{r.emoji}</span>
                    {it[r.key] > 0 && it[r.key]}
                  </button>
                ))}
                <div className="flex-1" />
                {canReject && (
                  <button
                    onClick={() => react(it, "reject")}
                    className={`chip text-xs ${myKind === "reject" ? "bg-red-500 text-white" : "bg-red-50 text-red-600"}`}
                  >
                    👎 {it.rejects > 0 ? it.rejects : "No está limpio"}
                  </button>
                )}
              </div>
            </article>
          );
        })
      )}
    </div>
  );
}
