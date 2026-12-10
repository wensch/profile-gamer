import type { NextConfig } from "next";

const config: NextConfig = {
  // O pacote compartilhado é TypeScript puro; o Next precisa compilá-lo.
  transpilePackages: ["@app/core"],
};

export default config;
