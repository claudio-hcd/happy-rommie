"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useApp } from "@/components/AppShell";
import { Avatar, ScoreRing } from "@/components/ui";
import { compressImage } from "@/lib/image";
import { scoreTitle } from "@/lib/format";
import { supabase } from "@/lib/supabase";

type Reminder = { id: string; minutes_before: number; chore_id: string | null };

const PRESETS = [
  { m: 15, label: "15 min" },
  { m: 60, label: "1 hora" },
  { m: 180, label: "3 horas" },
  { m: 1440, label: "1 día" },
];
const labelFor = (m: number) => PRESETS.find((p) => p.m === m)?.label ?? (m < 60 ? `${m} min` : m < 1440 ? `${Math.round(m / 60)} h` : `${Math.round(m / 1440)} días`);

export default function PerfilPage() {
  const router = useRouter();
  const { uid, profile, refresh, toast } = useApp();
  const [name, setName] = useState("");
  const [city, setCity] = useState("");
  const [bio, setBio] = useState("");
  const [isPublic, setIsPublic] = useState(false);
  const [looking, setLooking] = useState(false);
  const [saving, setSaving] = useState(false);
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [notifPerm, setNotifPerm] = useState<string>("default");

  useEffect(() => {
    if (!profile) return;
    setName(profile.full_name ?? "");
    setCity(profile.city ?? "");
    setBio(profile.bio ?? "");
    setIsPublic(profile.passport_public);
    setLooking(profile.looking_for_roommate);
  }, [profile]);

  const loadReminders = useCallback(async () => {
    const { data } = await supabase.from("reminders").select("*").eq("user_id", uid).order("minutes_before");
    setReminders((data ?? []) as Reminder[]);
  }, [uid]);

  useEffect(() => {
    loadReminders();
    if (typeof Notification !== "undefined") setNotifPerm(Notification.permission);
  }, [loadReminders]);

  async function save() {
    setSaving(true);
    const { error } = await supabase
      .from("profiles")
      .update({ full_name: name.trim(), city: city.trim() || null, bio: bio.trim() || null, passport_public: isPublic, looking_for_roommate: looking })
      .eq("id", uid);
    setSaving(false);
    if (error) return toast(error.message);
    toast("✅ Perfil guardado");
    refresh();
  }

  async function uploadAvatar(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const blob = await compressImage(file, 512);
    const path = `${uid}/avatar.jpg`;
    const { error } = await supabase.storage.from("avatars").upload(path, blob, { upsert: true, contentType: "image/jpeg" });
    if (error) return toast(error.message);
    const url = supabase.storage.from("avatars").getPublicUrl(path).data.publicUrl + `?t=${Date.now()}`;
    await supabase.from("profiles").update({ avatar_url: url }).eq("id", uid);
    toast("📷 Foto actualizada");
    refresh();
  }

  async function addReminder(m: number) {
    if (reminders.some((r) => r.minutes_before === m && !r.chore_id)) return;
    const { error } = await supabase.from("reminders").insert({ user_id: uid, minutes_before: m });
    if (error) return toast(error.message);
    loadReminders();
  }

  async function removeReminder(id: string) {
    await supabase.from("reminders").delete().eq("id", id);
    loadReminders();
  }

  async function askNotifications() {
    if (typeof Notification === "undefined") return toast("Tu navegador no soporta notificaciones (en iPhone, instala la app primero)");
    const p = await Notification.requestPermission();
    setNotifPerm(p);
    if (p === "granted") new Notification("Happy Roomie 🏠", { body: "¡Listo! Te avisaremos cuando te toque.", icon: "/icon-192.png" });
  }

  async function logout() {
    await supabase.auth.signOut();
    router.replace("/login");
  }

  if (!profile) return null;

  return (
    <div className="space-y-6">
      <header className="flex items-center gap-4">
        <label className="relative cursor-pointer">
          <Avatar name={profile.full_name} url={profile.avatar_url} size={80} />
          <span className="absolute -bottom-1 -right-1 rounded-full bg-white px-1.5 py-0.5 text-sm shadow">📷</span>
          <input type="file" accept="image/*" className="hidden" onChange={uploadAvatar} />
        </label>
        <div className="flex-1">
          <h1 className="h1 leading-tight">{profile.full_name}</h1>
          <p className="text-sm font-bold text-muted">{scoreTitle(profile.score)}</p>
        </div>
        <ScoreRing score={profile.score} size={64} />
      </header>

      <Link href={`/p/${profile.passport_slug}`} className="card flex items-center gap-3 bg-gradient-to-r from-coral to-grape text-white">
        <span className="text-3xl">🪪</span>
        <div className="flex-1">
          <div className="font-black">Ver mi Pasaporte Roomie</div>
          <div className="text-xs font-bold text-white/80">{isPublic ? "Público · compártelo con QR" : "Privado · solo tú lo ves"}</div>
        </div>
        <span className="text-xl">→</span>
      </Link>

      <section className="card space-y-4">
        <h2 className="h2">Mis datos</h2>
        <div>
          <label className="label">Nombre</label>
          <input className="input" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div>
          <label className="label">Comuna / ciudad</label>
          <input className="input" placeholder="Ej: Ñuñoa" value={city} onChange={(e) => setCity(e.target.value)} />
        </div>
        <div>
          <label className="label">Sobre mí</label>
          <textarea className="input min-h-20" placeholder="Ej: Ordenado, amo cocinar, cero fiestas entre semana" value={bio} onChange={(e) => setBio(e.target.value)} />
        </div>
        <Toggle on={isPublic} set={setIsPublic} title="Pasaporte público" text="Cualquiera con el link o QR puede verlo" />
        <Toggle on={looking} set={setLooking} title="Busco roomie" text="Aparecer en Explorar" />
        <button className="btn-primary w-full" disabled={saving} onClick={save}>
          {saving ? "Guardando…" : "Guardar"}
        </button>
      </section>

      <section className="card space-y-3">
        <h2 className="h2">🔔 Recordatorios</h2>
        <p className="text-sm font-semibold text-muted">Te avisamos antes de que venza cada tarea tuya.</p>
        <div className="flex flex-wrap gap-2">
          {reminders.map((r) => (
            <button key={r.id} onClick={() => removeReminder(r.id)} className="chip bg-ink text-white">
              {labelFor(r.minutes_before)} antes ✕
            </button>
          ))}
          {reminders.length === 0 && <span className="text-sm font-bold text-muted">Sin recordatorios</span>}
        </div>
        <div className="flex flex-wrap gap-2">
          {PRESETS.filter((p) => !reminders.some((r) => r.minutes_before === p.m)).map((p) => (
            <button key={p.m} onClick={() => addReminder(p.m)} className="chip bg-ink/5">
              ＋ {p.label}
            </button>
          ))}
        </div>
        {notifPerm !== "granted" && (
          <button className="btn-ghost w-full" onClick={askNotifications}>
            Activar notificaciones del teléfono
          </button>
        )}
      </section>

      <button className="btn-ghost w-full text-red-500" onClick={logout}>
        Cerrar sesión
      </button>
    </div>
  );
}

function Toggle({ on, set, title, text }: { on: boolean; set: (v: boolean) => void; title: string; text: string }) {
  return (
    <button type="button" onClick={() => set(!on)} className="flex w-full items-center gap-3 text-left">
      <div className="flex-1">
        <div className="font-extrabold">{title}</div>
        <div className="text-xs font-semibold text-muted">{text}</div>
      </div>
      <div className={`h-8 w-14 rounded-full p-1 transition ${on ? "bg-coral" : "bg-ink/15"}`}>
        <div className={`h-6 w-6 rounded-full bg-white shadow transition ${on ? "translate-x-6" : ""}`} />
      </div>
    </button>
  );
}
