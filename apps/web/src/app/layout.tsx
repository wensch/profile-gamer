import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { InstallButton } from "@/components/app/InstallButton";
import { VisitCounter } from "@/components/app/VisitCounter";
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
  applicationName: APP_NAME,
  appleWebApp: { capable: true, title: APP_NAME, statusBarStyle: "black-translucent" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#12171f",
  colorScheme: "dark",
  viewportFit: "cover",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className="min-h-dvh">
        <header className="no-print pt-safe sticky top-0 z-30 border-b border-line/50 bg-void/80 backdrop-blur-md">
          <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
            <Link href="/" className="flex items-center gap-2 text-ink hover:text-white">
              <Logo className="h-6 w-6 text-accent" />
              <span className="font-display text-sm font-bold tracking-[0.2em]">
                PROFILE<span className="text-accent">//</span>GAMER
              </span>
            </Link>
            <nav className="flex items-center gap-4">
              <Link
                href="/como-encontrar"
                className="hidden font-mono text-xs tracking-widest text-mute hover:text-accent sm:inline"
              >
                ACHAR MEU PERFIL
              </Link>
              {/* <a> comum: o dossiê precisa de carga completa para vir com a CSP dele (nonce). */}
              <a
                href="/p/exemplo"
                className="hidden font-mono text-xs tracking-widest text-mute hover:text-accent sm:inline"
              >
                VER EXEMPLO →
              </a>
              <InstallButton />
            </nav>
          </div>
        </header>
        {children}
        <footer className="no-print mx-auto max-w-6xl px-4 py-10 pb-28 text-center text-xs text-mute md:pb-10">
          <p>Projeto independente, sem afiliação com a Valve. Dados públicos obtidos pela Steam Web API.</p>
          <Link href="/privacidade" className="mt-1 inline-block py-3 text-ink underline underline-offset-2 hover:text-accent">
            Privacidade e contato
          </Link>
        </footer>
        <VisitCounter />
      </body>
    </html>
  );
}
