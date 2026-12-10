// Lê o .env da raiz e gera os arquivos de cada app com o prefixo certo.
// Segredos de servidor (GEMINI_API_KEY etc.) nunca são copiados para os apps.
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { publicVars, readEnv, root } from "./lib.mjs";

const vars = publicVars(readEnv());

const render = (prefix) =>
  Object.entries(vars)
    .map(([k, v]) => `${prefix}${k}=${v}`)
    .join("\n") + "\n";

writeFileSync(resolve(root, "apps/web/.env.local"), render("NEXT_PUBLIC_"));
writeFileSync(resolve(root, "apps/mobile/.env"), render("EXPO_PUBLIC_"));
console.log(`Gerado: apps/web/.env.local e apps/mobile/.env (${Object.keys(vars).length} variáveis públicas).`);
