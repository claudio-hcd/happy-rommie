"use client";

import { colorFor, initials, scoreColor } from "@/lib/format";

export function Avatar({ name, url, size = 40 }: { name: string; url?: string | null; size?: number }) {
  if (url) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={url} alt={name} width={size} height={size} className="shrink-0 rounded-full object-cover" style={{ width: size, height: size }} />;
  }
  return (
    <div
      className="flex shrink-0 items-center justify-center rounded-full font-black text-white"
      style={{ width: size, height: size, background: colorFor(name || "?"), fontSize: size * 0.38 }}
    >
      {initials(name)}
    </div>
  );
}

export function ScoreRing({ score, size = 64, stroke = 7, dark = false }: { score: number | null | undefined; size?: number; stroke?: number; dark?: boolean }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const value = score ?? 0;
  const pct = score == null ? 0 : Math.max(0, Math.min(1, value / 10));
  const color = scoreColor(score);
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={dark ? "rgba(255,255,255,0.2)" : "rgba(31,27,46,0.08)"} strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={dark ? "#fff" : color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct)}
          style={{ transition: "stroke-dashoffset 1s ease-out" }}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center font-black" style={{ fontSize: size * 0.3, color: dark ? "#fff" : undefined }}>
        {score == null ? "🌱" : value.toFixed(1)}
      </div>
    </div>
  );
}

export function Spinner() {
  return (
    <div className="flex justify-center py-16">
      <div className="h-10 w-10 animate-spin rounded-full border-4 border-coral/20 border-t-coral" />
    </div>
  );
}

export function Empty({ emoji, title, text }: { emoji: string; title: string; text?: string }) {
  return (
    <div className="card flex flex-col items-center py-10 text-center">
      <div className="text-5xl">{emoji}</div>
      <div className="mt-3 h2">{title}</div>
      {text && <p className="mt-1 text-sm font-semibold text-muted">{text}</p>}
    </div>
  );
}
