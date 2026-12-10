// Envia as variáveis PÚBLICAS do web para o projeto Vercel já vinculado (`npx vercel link`).
import { execFileSync } from "node:child_process";
import { resolve } from "node:path";
import { publicVars, readEnv, root } from "./lib.mjs";

const vars = publicVars(readEnv());
const cwd = resolve(root, "apps/web");

for (const [key, value] of Object.entries(vars)) {
  const name = `NEXT_PUBLIC_${key}`;
  for (const target of ["production", "development"]) {
    try {
      execFileSync("npx", ["vercel", "env", "add", name, target, "--force"], {
        cwd,
        input: value,
        stdio: ["pipe", "inherit", "inherit"],
      });
    } catch {
      console.error(`Falhou ao enviar ${name} (${target}). O projeto está vinculado? Rode \`npx vercel link\` em apps/web.`);
      process.exit(1);
    }
  }
}
console.log("Variáveis públicas enviadas para a Vercel (production e development).");
