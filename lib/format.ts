import type { Category } from "./types";

export const CATEGORIES: Record<Category, { emoji: string; label: string; color: string }> = {
  limpieza: { emoji: "🧽", label: "Limpieza", color: "#14b8a6" },
  cocina: { emoji: "🍳", label: "Cocina", color: "#ff6b4a" },
  orden: { emoji: "📦", label: "Orden", color: "#7c3aed" },
  basura: { emoji: "🗑️", label: "Basura", color: "#64748b" },
  compras: { emoji: "🛒", label: "Compras", color: "#fbbf24" },
  otro: { emoji: "✨", label: "Otro", color: "#ec4899" },
};

export function freqLabel(days: number) {
  if (days === 1) return "Diaria";
  if (days === 7) return "Semanal";
  if (days === 14) return "Cada 2 semanas";
  if (days === 30) return "Mensual";
  return `Cada ${days} días`;
}

export function dueLabel(iso: string): { text: string; tone: "ok" | "soon" | "late" } {
  const diff = new Date(iso).getTime() - Date.now();
  const min = Math.round(Math.abs(diff) / 60000);
  const h = Math.round(min / 60);
  const d = Math.round(h / 24);
  const span = min < 60 ? `${min} min` : h < 24 ? `${h} h` : `${d} ${d === 1 ? "día" : "días"}`;
  if (diff < 0) return { text: `Atrasada ${span}`, tone: "late" };
  return { text: `Vence en ${span}`, tone: diff < 3 * 3600 * 1000 ? "soon" : "ok" };
}

export function timeAgo(iso: string) {
  const min = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (min < 1) return "recién";
  if (min < 60) return `hace ${min} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `hace ${h} h`;
  const d = Math.round(h / 24);
  return `hace ${d} ${d === 1 ? "día" : "días"}`;
}

export function scoreColor(score: number | null | undefined) {
  if (score == null) return "#14b8a6";
  if (score >= 8) return "#16a34a";
  if (score >= 5) return "#f59e0b";
  return "#ef4444";
}

export function scoreTitle(score: number | null | undefined) {
  if (score == null) return "Roomie nuevo 🌱";
  if (score >= 9) return "Roomie ejemplar 🏆";
  if (score >= 7) return "Buen roomie 👍";
  if (score >= 5) return "Puede mejorar 🤏";
  return "Ojo con este roomie 👀";
}

export function initials(name: string) {
  return (name || "?")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");
}

const PALETTE = ["#ff6b4a", "#7c3aed", "#14b8a6", "#fbbf24", "#ec4899", "#3b82f6", "#22c55e"];
export function colorFor(seed: string) {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return PALETTE[h % PALETTE.length]!;
}
