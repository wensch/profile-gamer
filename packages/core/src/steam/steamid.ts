// Interpreta o que o usuário cola na busca: SteamID64, apelido, ou link de perfil.

export type SteamInput =
  | { kind: "id64"; value: string }
  | { kind: "vanity"; value: string }
  | { kind: "demo"; value: "aceitavel" };

export const DEMO_SLUG = "aceitavel";

const ID64 = /^7656119\d{10}$/;
const VANITY = /^[A-Za-z0-9_-]{2,32}$/;

export function isSteamId64(value: string): boolean {
  return ID64.test(value);
}

/** Retorna null quando a entrada não parece um perfil Steam. */
export function parseSteamInput(raw: string): SteamInput | null {
  let s = decodeURIComponent(raw ?? "").trim();
  if (!s) return null;
  if (s.toLowerCase() === DEMO_SLUG || s.toLowerCase() === "demo") return { kind: "demo", value: DEMO_SLUG };

  // Links: steamcommunity.com/id/xxx, /profiles/765..., s.team/p/... não é suportado.
  const url = s.match(/steamcommunity\.com\/(id|profiles)\/([^/?#\s]+)/i);
  if (url) {
    const [, type, value] = url;
    if (type.toLowerCase() === "profiles") return ID64.test(value) ? { kind: "id64", value } : null;
    return VANITY.test(value) ? { kind: "vanity", value } : null;
  }

  // Formatos curtos: "id/xxx" ou "profiles/765..."
  s = s.replace(/^\/+|\/+$/g, "");
  const short = s.match(/^(id|profiles)\/(.+)$/i);
  if (short) return parseSteamInput(`steamcommunity.com/${short[1]}/${short[2]}`);

  if (ID64.test(s)) return { kind: "id64", value: s };
  if (VANITY.test(s)) return { kind: "vanity", value: s };
  return null;
}

/** Slug usado nas URLs compartilháveis (/p/[slug]). */
export function inputToSlug(input: SteamInput): string {
  return input.value;
}
