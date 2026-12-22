import type { NextConfig } from "next";

import { buildCsp } from "./src/lib/csp";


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
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
      {
        // /p/* e /comparar/* recebem do proxy a CSP (com nonce; ver src/lib/csp.ts).
        source: "/((?!api/img|p/|comparar/).*)",
        headers: [{ key: "Content-Security-Policy", value: buildCsp() }],
      },
    ];
  },
};

export default config;
