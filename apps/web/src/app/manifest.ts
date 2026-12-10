import type { MetadataRoute } from "next";
import { BRAND } from "@/lib/brand";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${BRAND.name} · Dossiê Gamer`,
    short_name: BRAND.shortName,
    description: "Cole seu perfil Steam e receba um dossiê completo do seu jeito de jogar.",
    id: "/",
    start_url: "/?source=app",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: BRAND.bg,
    theme_color: BRAND.bg,
    lang: "pt-BR",
    categories: ["games", "entertainment"],
    icons: [
      { src: "/icons/192", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/512", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Ver exemplo", url: "/p/aceitavel" },
      { name: "Como achar meu perfil", url: "/como-encontrar" },
    ],
  };
}
