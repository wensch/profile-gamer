import type { NextConfig } from "next";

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
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default config;
