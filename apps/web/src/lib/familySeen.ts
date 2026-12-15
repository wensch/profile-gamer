import "server-only";
import { aiConfigured, botClient } from "./ai";

// Jogos da Família Steam já vistos em cada perfil (tabela profile_gamer_family_seen).
// A Steam só mostra os jogados nas últimas 2 semanas; guardando o que aparece, eles
// continuam no dossiê depois. Só a conta técnica do servidor lê e escreve (RLS por auth.uid()).

const TABLE = "profile_gamer_family_seen";

export type SeenGame = { appid: number; playtime_forever: number };

export async function loadFamilySeen(steamId: string): Promise<SeenGame[]> {
  if (!aiConfigured()) return [];
  try {
    const client = await botClient();
    const { data, error } = await client
      .from(TABLE)
      .select("app_id, minutes")
      .eq("steam_id", steamId)
      .limit(300)
      .returns<{ app_id: number; minutes: number }[]>();
    if (error) throw error;
    return (data ?? []).map((r) => ({ appid: r.app_id, playtime_forever: r.minutes }));
  } catch (e) {
    console.error("profile-gamer: leitura de jogos da família falhou", (e as Error).message);
    return [];
  }
}

export async function saveFamilySeen(steamId: string, games: SeenGame[]): Promise<void> {
  if (!aiConfigured() || !games.length) return;
  try {
    const client = await botClient();
    const now = new Date().toISOString();
    const { error } = await client.from(TABLE).upsert(
      games.slice(0, 300).map((g) => ({
        steam_id: steamId,
        app_id: g.appid,
        minutes: Math.max(0, Math.round(g.playtime_forever)),
        last_seen: now,
      })),
      { onConflict: "owner_id,steam_id,app_id" },
    );
    if (error) throw error;
  } catch (e) {
    console.error("profile-gamer: gravação de jogos da família falhou", (e as Error).message);
  }
}
