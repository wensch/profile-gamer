// Publica o backend: guarda a chave do Gemini como secret e faz deploy do gateway.
// Precisa de SUPABASE_ACCESS_TOKEN e GEMINI_API_KEY (variáveis da sessão ou .env).
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { execFileSync } from "node:child_process";
import { parseEnv, root } from "./lib.mjs";

const fileEnv = (name) => {
  const p = resolve(root, name);
  return existsSync(p) ? parseEnv(readFileSync(p, "utf8")) : {};
};
// Ordem (o último vence): .env.defaults -> .env -> variáveis da sessão.
const env = { ...fileEnv(".env.defaults"), ...fileEnv(".env") };
for (const k of ["SUPABASE_PROJECT_REF", "GEMINI_API_KEY", "GEMINI_MODEL"]) {
  if (process.env[k]) env[k] = process.env[k];
}

for (const key of ["SUPABASE_PROJECT_REF", "GEMINI_API_KEY"]) {
  if (!env[key]) {
    console.error(`Falta ${key} (defina na sessão ou no .env).`);
    process.exit(1);
  }
}
if (!process.env.SUPABASE_ACCESS_TOKEN) {
  console.warn("Aviso: SUPABASE_ACCESS_TOKEN não definido; a CLI do Supabase pode pedir login.");
}

const run = (args) => execFileSync("npx", ["supabase", ...args], { cwd: root, stdio: "inherit" });

run(["link", "--project-ref", env.SUPABASE_PROJECT_REF]);
run(["secrets", "set", `GEMINI_API_KEY=${env.GEMINI_API_KEY}`, `GEMINI_MODEL=${env.GEMINI_MODEL || "gemini-flash-latest"}`]);
run(["functions", "deploy", "ai-gateway"]);

// Migrations NÃO são aplicadas aqui de propósito: o projeto Supabase é compartilhado
// com outros apps. Quando um app precisar de tabelas, rode `npx supabase db push` conscientemente.
