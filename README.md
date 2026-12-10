# app-base

Base para testar ideias rápido: **Next.js (web) + Expo/React Native (mobile)** com Supabase, Gemini e Firebase (opcional) já ligados.

```
apps/web          Next.js (App Router)
apps/mobile       Expo + expo-router
packages/core     código compartilhado: cliente Supabase, cliente de IA, Firebase opcional
supabase/         Edge Function `ai-gateway` (Gemini) + migrations
scripts/          bootstrap, sync-env, deploy-supabase, vercel-env
```

## Configuração única (feita uma vez, tudo na nuvem)

Nada fica no seu computador.

1. **Valores públicos já estão no repo**: `.env.defaults` tem a URL, a anon key e o project ref do Supabase "base-dev". Podem ser commitados (a anon key é pública; quem protege os dados é o RLS).
2. **Chave do Gemini fica só no Supabase**, como secret da Edge Function. Os apps nunca a recebem. Duas formas de publicar o gateway (uma vez):
   - **Pelo painel (sem CLI)**: Supabase Dashboard -> Edge Functions -> criar `ai-gateway` e colar o conteúdo de `supabase/functions/ai-gateway/index.ts`; depois Edge Functions -> Secrets -> adicionar `GEMINI_API_KEY` (e, se quiser, `GEMINI_MODEL`).
   - **Pela CLI**: com `SUPABASE_ACCESS_TOKEN` e `GEMINI_API_KEY` definidos como variáveis do ambiente da sessão, `pnpm supabase:deploy`.
3. No GitHub, marque este repo como **Template repository**.

Extras opcionais, se um app precisar: coloque `FIREBASE_*` como variáveis do ambiente da sua sessão na nuvem, e o `bootstrap` as inclui.

## Novo app em 3 comandos

```
# "Use this template" no GitHub, clone, e dentro da pasta:
pnpm install
pnpm bootstrap meu-app      # cria .env a partir de .env.defaults (+ variáveis da sessão) e gera os envs de web e mobile
pnpm dev:web                # ou: pnpm dev:mobile
```

## Como as credenciais fluem

| Variável | Onde vive | Chega nos apps? |
|---|---|---|
| `SUPABASE_URL`, `SUPABASE_ANON_KEY` | `.env` | Sim (públicas por design) |
| `FIREBASE_*` | `.env` | Sim (config web do Firebase é pública) |
| `GEMINI_API_KEY` | `.env` só para deploy; vira *secret* da Edge Function | **Nunca** |
| `service_role` do Supabase | não use no app | **Nunca** |

`pnpm env` converte o `.env` da raiz em `apps/web/.env.local` (`NEXT_PUBLIC_*`) e `apps/mobile/.env` (`EXPO_PUBLIC_*`).

## Gateway de IA (Gemini)

Os apps não têm chave de IA. Eles chamam `ai.ask("...")`, que vai para a Edge Function `ai-gateway`, a única que conhece a chave, e só responde a usuário logado.

Publicar (uma vez, ou ao mudar a chave/modelo):
```
pnpm supabase:deploy   # link, secrets set, functions deploy (não aplica migrations)
```
Como o gateway é compartilhado, os outros apps que usarem o **mesmo projeto Supabase** já ganham a IA sem configurar nada.

## Supabase compartilhado

- Use um projeto "sandbox" para os protótipos. O plano grátis limita a quantidade de projetos.
- Prefixe as tabelas com o nome do app (`meuapp_notes`) para não colidirem.
- Toda tabela com RLS ligado (veja `supabase/migrations/` como exemplo).

## Deploy do web na Vercel

```
cd apps/web && npx vercel link && cd ../..
pnpm vercel:env        # envia só as variáveis públicas
```
No projeto Vercel, defina o Root Directory como `apps/web`.

## Firebase (opcional)

```ts
import { createFirebaseApp } from "@app/core/firebase";
const app = createFirebaseApp({ apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY, /* ... */ });
```
Só quem importa `@app/core/firebase` carrega o Firebase no bundle.

## Mobile: observações

- Na primeira vez, rode `cd apps/mobile && npx expo install --fix` para alinhar as versões do Expo SDK.
- `pnpm dev:mobile` abre o Expo; escaneie o QR no Expo Go.
- O `.npmrc` usa `node-linker=hoisted` (necessário para o Metro funcionar com pnpm).

## Regras de ouro

- Nunca commite `.env`. O `.gitignore` já bloqueia.
- Variáveis `NEXT_PUBLIC_*` e `EXPO_PUBLIC_*` vão para o navegador/app. Só coloque ali o que é público.
- Se uma chave vazar, gere outra no painel do serviço.
