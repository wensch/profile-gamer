import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

export function parseEnv(text) {
  const out = {};
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const i = line.indexOf("=");
    if (i < 1) continue;
    out[line.slice(0, i).trim()] = line.slice(i + 1).trim().replace(/^(['"])(.*)\1$/, "$2");
  }
  return out;
}

export function readEnv(path = resolve(root, ".env")) {
  if (!existsSync(path)) {
    console.error(`Arquivo ${path} não existe. Rode \`pnpm bootstrap <nome-do-app>\` primeiro.`);
    process.exit(1);
  }
  return parseEnv(readFileSync(path, "utf8"));
}

/** Variáveis seguras para o cliente (web/mobile). Segredos de servidor ficam de fora. */
export function publicVars(env) {
  const out = {};
  for (const key of ["APP_NAME", "SUPABASE_URL", "SUPABASE_ANON_KEY"]) {
    if (env[key]) out[key] = env[key];
  }
  for (const [k, v] of Object.entries(env)) {
    if (k.startsWith("FIREBASE_") && v) out[k] = v;
  }
  return out;
}
