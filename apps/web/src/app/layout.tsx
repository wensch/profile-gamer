import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { Logo } from "@/components/ui/Logo";
import "@fontsource-variable/inter";
import "@fontsource-variable/space-grotesk";
import "@fontsource-variable/jetbrains-mono";
import "./globals.css";

const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME ?? "Profile Gamer";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: { default: `${APP_NAME} · Dossiê de Inteligência Gamer`, template: `%s · ${APP_NAME}` },
  description:
    "Cole seu perfil Steam e receba um dossiê completo: arquétipo gamer, pilares de gênero, padrões de comportamento e raio-x da wishlist.",
  openGraph: { type: "website", siteName: APP_NAME, locale: "pt_BR" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#12171f" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className="min-h-dvh">
        <header className="no-print sticky top-0 z-30 border-b border-line/50 bg-void/80 backdrop-blur-md">
          <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
            <Link href="/" className="flex items-center gap-2 text-ink hover:text-white">
              <Logo className="h-6 w-6 text-accent" />
              <span className="font-display text-sm font-bold tracking-[0.2em]">
                PROFILE<span className="text-accent">//</span>GAMER
              </span>
            </Link>
            <Link href="/p/aceitavel" className="font-mono text-xs tracking-widest text-mute hover:text-accent">
              VER EXEMPLO →
            </Link>
          </div>
        </header>
        {children}
        <footer className="no-print mx-auto max-w-6xl px-4 py-10 text-center text-xs text-mute">
          Projeto independente, sem afiliação com a Valve. Dados públicos obtidos pela Steam Web API.
        </footer>
      </body>
    </html>
  );
}
