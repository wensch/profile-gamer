"use client";

// "Meu perfil" para comparar: guardado só no aparelho (localStorage), nunca no servidor.
const KEY = "profile-gamer:me";

export function readMe(): string {
  try {
    return localStorage.getItem(KEY) ?? "";
  } catch {
    return "";
  }
}

export function saveMe(slug: string) {
  try {
    localStorage.setItem(KEY, slug);
  } catch {
    /* modo privado: ignora */
  }
}
