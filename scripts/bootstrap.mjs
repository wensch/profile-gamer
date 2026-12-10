// Uso: pnpm bootstrap meu-app
// Copia suas credenciais do arquivo mestre (~/.app-base.env) para o .env deste projeto.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { resolve } from "node:path";
import { execFileSync } from "node:child_process";
import { parseEnv, root } from "./lib.mjs";

const name = process.argv[2];
if (!name || !/^[a-z0-9][a-z0-9-]*$/.test(name)) {
  console.error("Uso: pnpm bootstrap <nome-do-app>   (minúsculas, números e hífen)");
  process.exit(1);
}

// Ordem (o último vence): .env.defaults do repo -> variáveis de ambiente da sessão -> arquivo mestre local (opcional).
const defaultsPath = resolve(root, ".env.defaults");
const masterPath = process.env.APP_BASE_MASTER_ENV ?? resolve(homedir(), ".app-base.env");
const KNOWN = [
  "SUPABASE_URL", "SUPABASE_ANON_KEY", "SUPABASE_PROJECT_REF", "GEMINI_API_KEY", "GEMINI_MODEL",
  "FIREBASE_API_KEY", "FIREBASE_AUTH_DOMAIN", "FIREBASE_PROJECT_ID", "FIREBASE_APP_ID",
];

const envPath = resolve(root, ".env");
const syncEnv = () =>
  execFileSync(process.execPath, [resolve(root, "scripts/sync-env.mjs")], { stdio: "inherit" });

if (existsSync(envPath)) {
  console.log(".env já existe; mantido sem alterações (apague-o se quiser recomeçar).");
  syncEnv();
  process.exit(0);
}

const fromDefaults = existsSync(defaultsPath) ? parseEnv(readFileSync(defaultsPath, "utf8")) : {};
const fromSession = Object.fromEntries(KNOWN.filter((k) => process.env[k]).map((k) => [k, process.env[k]]));
const fromMaster = existsSync(masterPath) ? parseEnv(readFileSync(masterPath, "utf8")) : {};
const merged = { APP_NAME: name, ...fromDefaults, ...fromSession, ...fromMaster };
const lines = Object.entries(merged).map(([k, v]) => `${k}=${v}`);
writeFileSync(envPath, lines.join("\n") + "\n", { mode: 0o600 });
console.log(`.env criado para "${name}".`);

syncEnv();
