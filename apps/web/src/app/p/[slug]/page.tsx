import type { Metadata } from "next";
import { headers } from "next/headers";
import { cache } from "react";
import { DossierView } from "@/components/dossier/DossierView";
import { ErrorState } from "@/components/dossier/ErrorState";
import { aiConfigured, getCachedReading } from "@/lib/ai";
import { packDossier, pickMusic, safeDecode, trimDossier } from "@app/core/steam";
import { getDossier, SteamError } from "@/lib/steam";

export const maxDuration = 60;

type Props = { params: Promise<{ slug: string }> };

// Deduplica a chamada entre generateMetadata e a página.
const load = cache(async (slug: string) => {
  try {
    return { dossier: await getDossier(safeDecode(slug)) };
  } catch (e) {
    if (e instanceof SteamError) return { error: { code: e.code, message: e.message } };
    throw e;
  }
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const r = await load(slug);
  // Erro (perfil inexistente, privado, link quebrado): a página mostra a explicação, mas não
  // entra no Google como se fosse um dossiê.
  if (!r.dossier) return { title: "Dossiê indisponível", robots: { index: false, follow: false } };
  const { profile, archetype, metrics } = r.dossier;
  const description = `“${archetype.title}” · ${metrics.totalGames} jogos · ${Math.round(
    metrics.totalMinutes / 60,
  ).toLocaleString("pt-BR")}h · ${metrics.wishlistCount} na wishlist`;
  return {
    title: `Dossiê de ${profile.personaName}`,
    description,
    openGraph: { title: `Dossiê Gamer de ${profile.personaName}`, description },
    twitter: { card: "summary_large_image", title: `Dossiê Gamer de ${profile.personaName}`, description },
  };
}

export default async function DossierPage({ params }: Props) {
  const { slug } = await params;
  const r = await load(slug);
  if (!r.dossier) return <ErrorState code={r.error.code} message={r.error.message} />;

  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  // Endereço oficial (curto) quando configurado; senão, o host que recebeu a visita.
  const origin = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ?? `${proto}://${host}`;
  const shareUrl = `${origin}/p/${encodeURIComponent(slug)}`;

  // Leitura de IA já gerada (cache). Nunca derruba a página se falhar.
  const ai = aiConfigured()
    ? await Promise.race([
        getCachedReading(r.dossier.profile.steamId).catch(() => null),
        new Promise<null>((res) => setTimeout(() => res(null), 4000)),
      ])
    : null;

  // Aqui, com a biblioteca inteira: no navegador ela pode chegar cortada.
  const music = pickMusic(r.dossier);

  return (
    <DossierView
      // Perfil grande: só parte das listas vai agora; o explorador busca o resto depois.
      dossier={trimDossier(packDossier(r.dossier), [ai?.reading, music])}
      music={music}
      shareUrl={shareUrl}
      query={safeDecode(slug)}
      aiEnabled={aiConfigured()}
      initialAi={ai}
    />
  );
}
