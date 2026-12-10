// Interpreta o que o usuário cola na busca: SteamID64, apelido, ou link de perfil.

export type SteamInput =
  | { kind: "id64"; value: string }
  | { kind: "vanity"; value: string }
  | { kind: "demo"; value: "exemplo" };

export const DEMO_SLUG = "exemplo";
/** Endereços antigos do exemplo, que continuam funcionando. */
const DEMO_ALIASES = ["demo", "aceitavel"];

const ID64 = /^7656119\d{10}$/;
const ID64_BASE = BigInt("76561197960265728");

/** Converte o número da conta (código de amigo / SteamID3) em SteamID64. */
export function accountIdToId64(accountId: string | number): string | null {
  const n = BigInt(accountId);
  if (n <= BigInt(0) || n > BigInt(4294967295)) return null;
  const id = (ID64_BASE + n).toString();
  return ID64.test(id) ? id : null;
}
const VANITY = /^[A-Za-z0-9_-]{2,32}$/;

export function isSteamId64(value: string): boolean {
  return ID64.test(value);
}

/** Retorna null quando a entrada não parece um perfil Steam. */
/** decodeURIComponent que não quebra com "%" solto (ex.: "100%"): devolve o texto como veio. */
export function safeDecode(s: string): string {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
}

export function parseSteamInput(raw: string): SteamInput | null {
  let s = safeDecode(raw ?? "").trim();
  if (!s) return null;
  if (s.toLowerCase() === DEMO_SLUG || DEMO_ALIASES.includes(s.toLowerCase())) return { kind: "demo", value: DEMO_SLUG };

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

  // SteamID3 "[U:1:123456]" e SteamID antigo "STEAM_0:1:123456".
  const id3 = s.match(/^\[?U:1:(\d{1,10})\]?$/i);
  if (id3) {
    const id = accountIdToId64(id3[1]);
    return id ? { kind: "id64", value: id } : null;
  }
  const legacy = s.match(/^STEAM_[0-5]:([01]):(\d{1,10})$/i);
  if (legacy) {
    const id = accountIdToId64(Number(legacy[2]) * 2 + Number(legacy[1]));
    return id ? { kind: "id64", value: id } : null;
  }

  // Código de amigo (app da Steam → Amigos → Adicionar amigo): só números, até 10 dígitos.
  if (/^\d{3,10}$/.test(s)) {
    const id = accountIdToId64(s);
    return id ? { kind: "id64", value: id } : null;
  }

  if (VANITY.test(s)) return { kind: "vanity", value: s };
  return null;
}

/** Slug usado nas URLs compartilháveis (/p/[slug]). */
export function inputToSlug(input: SteamInput): string {
  return input.value;
}
