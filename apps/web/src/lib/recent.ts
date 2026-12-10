"use client";

// Perfis vistos recentemente, guardados só no aparelho (localStorage).
export type RecentProfile = { slug: string; name: string; avatar: string | null; archetype: string; at: number };

const KEY = "profile-gamer:recent";
const MAX = 8;

export function readRecent(): RecentProfile[] {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(list) ? list.filter((p) => p && typeof p.slug === "string").slice(0, MAX) : [];
  } catch {
    return [];
  }
}

export function pushRecent(p: Omit<RecentProfile, "at">) {
  try {
    const list = readRecent().filter((r) => r.slug !== p.slug);
    list.unshift({ ...p, at: Date.now() });
    localStorage.setItem(KEY, JSON.stringify(list.slice(0, MAX)));
  } catch {
    /* modo privado: ignora */
  }
}

export function clearRecent() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignora */
  }
}
