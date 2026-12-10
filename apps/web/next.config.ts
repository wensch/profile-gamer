import type { NextConfig } from "next";

// Política completa em modo de TESTE (Report-Only): o navegador não bloqueia nada, só avisa
// em /api/csp-report o que seria bloqueado. Quando os avisos sumirem dos logs da Vercel,
// dá para trocar a chave para "Content-Security-Policy" e passar a valer.
const CSP_REPORT_ONLY = [
  "default-src 'self'",
  // O Next injeta scripts inline para hidratar a página.
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://*.steamstatic.com https://steamcdn-a.akamaihd.net",
  "media-src 'self' blob:",
  "font-src 'self' data:",
  "connect-src 'self'",
  "worker-src 'self' blob:",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "report-uri /api/csp-report",
].join("; ");

const config: NextConfig = {
  // O pacote compartilhado é TypeScript puro; o Next precisa compilá-lo.
  transpilePackages: ["@app/core"],
  poweredByHeader: false,
  // Cabeçalhos básicos de segurança: o site não deve ser embutido por terceiros (clickjacking)
  // nem ter tipos de arquivo "adivinhados" pelo navegador.
  async headers() {
    return [
      {
        // /api/img manda a própria CSP (mais restrita); aqui ela não pode ser sobrescrita.
        source: "/((?!api/img).*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
          { key: "Content-Security-Policy-Report-Only", value: CSP_REPORT_ONLY },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default config;
