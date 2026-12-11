"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import type { Household, Member, Profile } from "@/lib/types";
import { Spinner } from "./ui";

type AppCtx = {
  session: Session;
  uid: string;
  profile: Profile | null;
  household: Household | null;
  members: Member[];
  refresh: () => Promise<void>;
  toast: (msg: string) => void;
};

const Ctx = createContext<AppCtx | null>(null);
export function useApp() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useApp fuera de AppShell");
  return c;
}

const NAV = [
  { href: "/", emoji: "✅", label: "Turnos" },
  { href: "/muro", emoji: "📸", label: "Muro" },
  { href: "/hogar", emoji: "🏠", label: "Hogar" },
  { href: "/explorar", emoji: "🔎", label: "Explorar" },
  { href: "/perfil", emoji: "🪪", label: "Perfil" },
];

// Pantallas que funcionan aunque el usuario aún no tenga hogar
const NO_HOUSEHOLD_OK = ["/perfil", "/explorar"];

export default function AppShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [household, setHousehold] = useState<Household | null | undefined>(undefined);
  const [members, setMembers] = useState<Member[]>([]);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const toast = useCallback((msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg((m) => (m === msg ? null : m)), 3500);
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (session === null) router.replace(pathname === "/" ? "/inicio" : "/login");
  }, [session, router, pathname]);

  const uid = session?.user.id;

  const refresh = useCallback(async () => {
    if (!uid) return;
    const [{ data: p }, { data: hm }] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", uid).single(),
      supabase.from("household_members").select("household_id, households(*)").eq("user_id", uid).order("joined_at"),
    ]);
    setProfile(p as Profile | null);
    const h = ((hm?.[0] as any)?.households ?? null) as Household | null;
    setHousehold(h);
    if (h) {
      const { data: ms } = await supabase
        .from("household_members")
        .select("profiles(id, full_name, avatar_url, score, passport_slug)")
        .eq("household_id", h.id)
        .order("joined_at");
      setMembers((ms ?? []).map((m: any) => m.profiles as Member));
    } else {
      setMembers([]);
    }
  }, [uid]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  // Recordatorios y avisos en tiempo real (tabla notifications)
  useEffect(() => {
    if (!uid) return;
    const ch = supabase
      .channel(`notif-${uid}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "notifications", filter: `user_id=eq.${uid}` }, (payload) => {
        const n = payload.new as { title: string; body: string | null };
        toast(`🔔 ${n.title}${n.body ? " · " + n.body : ""}`);
        if (typeof Notification !== "undefined" && Notification.permission === "granted") {
          try {
            new Notification(n.title, { body: n.body ?? undefined, icon: "/icon-192.png" });
          } catch {}
        }
        refresh();
      })
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [uid, toast, refresh]);

  if (!session || household === undefined) {
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <Spinner />
      </div>
    );
  }

  const needsHousehold = !household && !NO_HOUSEHOLD_OK.includes(pathname);

  return (
    <Ctx.Provider value={{ session, uid: session.user.id, profile, household, members, refresh, toast }}>
      <main className="mx-auto min-h-dvh max-w-md px-4 pb-28 pt-6">{needsHousehold ? <Onboarding /> : children}</main>

      {toastMsg && (
        <div className="fixed inset-x-0 top-4 z-50 mx-auto w-[92%] max-w-md animate-pop rounded-2xl bg-ink px-4 py-3 text-center font-bold text-white shadow-xl">
          {toastMsg}
        </div>
      )}

      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-ink/5 bg-white/90 backdrop-blur pb-[env(safe-area-inset-bottom)]">
        <div className="mx-auto flex max-w-md justify-around px-2 py-2">
          {NAV.map((n) => {
            const active = n.href === "/" ? pathname === "/" : pathname.startsWith(n.href);
            return (
              <Link
                key={n.href}
                href={n.href}
                className={`flex w-16 flex-col items-center rounded-2xl py-1.5 text-[11px] font-extrabold transition ${active ? "bg-coral/10 text-coral" : "text-muted"}`}
              >
                <span className={`text-xl transition ${active ? "scale-110" : "grayscale-[60%]"}`}>{n.emoji}</span>
                {n.label}
              </Link>
            );
          })}
        </div>
      </nav>
    </Ctx.Provider>
  );
}

function Onboarding() {
  const { refresh, toast, profile } = useApp();
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);

  async function create() {
    if (!name.trim()) return;
    setBusy(true);
    const { error } = await supabase.rpc("create_household", { p_name: name.trim() });
    setBusy(false);
    if (error) return toast(error.message);
    toast("🏠 ¡Hogar creado! Comparte el código con tus roomies");
    refresh();
  }

  async function join() {
    if (!code.trim()) return;
    setBusy(true);
    const { error } = await supabase.rpc("join_household", { p_code: code.trim() });
    setBusy(false);
    if (error) return toast(error.message);
    toast("🎉 ¡Te uniste al hogar!");
    refresh();
  }

  return (
    <div className="space-y-5">
      <div className="pt-6 text-center">
        <div className="text-6xl">🏡</div>
        <h1 className="mt-3 h1">Hola{profile?.full_name ? `, ${profile.full_name.split(" ")[0]}` : ""} 👋</h1>
        <p className="mt-1 font-semibold text-muted">Para empezar, crea tu hogar o únete al de tus roomies.</p>
      </div>

      <div className="card space-y-3">
        <div className="h2">🏠 Crear un hogar</div>
        <input className="input" placeholder="Ej: Depto Providencia" value={name} onChange={(e) => setName(e.target.value)} />
        <button className="btn-primary w-full" disabled={busy || !name.trim()} onClick={create}>
          Crear hogar
        </button>
      </div>

      <div className="text-center text-sm font-extrabold text-muted">— o —</div>

      <div className="card space-y-3">
        <div className="h2">🔑 Unirme con código</div>
        <input
          className="input text-center text-2xl tracking-[0.4em] uppercase"
          placeholder="ABC123"
          maxLength={6}
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
        />
        <button className="btn-dark w-full" disabled={busy || code.trim().length < 6} onClick={join}>
          Unirme
        </button>
      </div>
    </div>
  );
}
