"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) router.replace("/");
    });
  }, [router]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    const res =
      mode === "in"
        ? await supabase.auth.signInWithPassword({ email, password })
        : await supabase.auth.signUp({ email, password, options: { data: { full_name: name.trim() } } });
    setBusy(false);
    if (res.error) return setMsg(res.error.message);
    if (!res.data.session) return setMsg("📬 Revisa tu correo para confirmar la cuenta.");
    router.replace("/");
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-5 py-10">
      <div className="text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/icon-192.png" alt="" className="mx-auto h-24 w-24 animate-pop rounded-[28px] shadow-xl" />
        <h1 className="mt-5 text-4xl font-black tracking-tight">Happy Roomie</h1>
        <p className="mt-2 text-lg font-bold text-muted">
          Como la nota de Uber,
          <br />
          pero para <span className="text-coral">roomies</span>.
        </p>
      </div>

      <div className="mt-8 grid grid-cols-3 gap-2 text-center text-xs font-extrabold text-muted">
        <div className="card p-3"><div className="text-2xl">🎡</div>Repartan tareas</div>
        <div className="card p-3"><div className="text-2xl">📸</div>Demuéstralo con foto</div>
        <div className="card p-3"><div className="text-2xl">🪪</div>Gana tu pasaporte</div>
      </div>

      <form onSubmit={submit} className="card mt-6 space-y-3">
        <div className="grid grid-cols-2 gap-1 rounded-2xl bg-ink/5 p-1">
          {(["in", "up"] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={`rounded-xl py-2 text-sm font-extrabold transition ${mode === m ? "bg-white shadow" : "text-muted"}`}
            >
              {m === "in" ? "Entrar" : "Crear cuenta"}
            </button>
          ))}
        </div>
        {mode === "up" && <input className="input" placeholder="Tu nombre" value={name} onChange={(e) => setName(e.target.value)} required />}
        <input className="input" type="email" placeholder="correo@ejemplo.com" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
        <input
          className="input"
          type="password"
          placeholder="Contraseña (mín. 6)"
          minLength={6}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          autoComplete={mode === "in" ? "current-password" : "new-password"}
        />
        {msg && <p className="rounded-xl bg-coral/10 px-3 py-2 text-sm font-bold text-coral-dark">{msg}</p>}
        <button className="btn-primary w-full text-lg" disabled={busy}>
          {busy ? "..." : mode === "in" ? "Entrar" : "Crear mi cuenta"}
        </button>
      </form>
    </main>
  );
}
