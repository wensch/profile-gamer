# profile-gamer

**Dossiê de Inteligência Gamer.** Cole o link de qualquer perfil público da Steam (ou o SteamID64, ou só o apelido) e receba um dossiê visual e interativo: arquétipo gamer, raio-x numérico, pilares de gênero, padrões de comportamento ("8 ou 80") e explorador completo da biblioteca e da wishlist. Sem login.

Exemplo pronto, sem precisar de chave: `/p/exemplo` (persona fictícia "PixelNômade").

```
apps/web          Next.js 16 (App Router) + Tailwind v4 + Recharts — o site
apps/mobile       Expo + expo-router — tela de demonstração com o mesmo motor
packages/core     @app/core: Supabase/IA do template + @app/core/steam (tipos, análise, exportação)
supabase/         Edge Function ai-gateway (compartilhada) + migrations 
scripts/          bootstrap, sync-env, deploy-supabase, vercel-env, build-demo
```

## Como funciona

```
navegador ──> /p/[perfil]  (Server Component)
              /api/steam/analyze?q=   /api/steam/profile?q=
                    │
                    ▼
        apps/web/src/lib/steam.ts   (só servidor; guarda a STEAM_API_KEY; cache de 15 min)
          ├─ ResolveVanityURL  (ou ?xml=1 sem chave)        apelido -> SteamID64
          ├─ GetPlayerSummaries (ou ?xml=1 sem chave)        nome, avatar, privacidade
          ├─ GetOwnedGames + GetPlayerAchievements           biblioteca, horas, conquistas  [exige chave]
          ├─ IWishlistService/GetWishlist                    wishlist completa              [sem chave]
          └─ IStoreBrowseService/GetItems (lotes de 100)     preço R$, lançamento, tags, notas, capa
             └─ fallback /api/appdetails                     itens fora da loja
                    │
                    ▼
        @app/core/steam  analyzeProfile()  ->  Dossier  ->  UI / .md / .txt / .json / PDF
```

- **Motor de análise** (`packages/core/src/steam/`): puro, sem I/O, roda no servidor, no navegador e no mobile.
  - `pillars.ts`: classifica cada jogo em pilares (catálogo curado + tags da Steam).
  - `analyze.ts`: métricas, pilares, faixas de preço, insights e arquétipo dinâmico.
  - `markdown.ts`: exportação no formato do dossiê de referência.
- **Modo demo**: `packages/core/src/steam/demo/` traz o perfil fictício "PixelNômade": biblioteca, horas, conquistas e wishlist inventadas, geradas por `node scripts/build-demo.mjs` (que só busca na loja da Steam os appids das capas e os preços).
- **Compartilhamento**: cada dossiê tem URL própria (`/p/<apelido ou SteamID64>`) e imagem Open Graph gerada na hora (`/p/<slug>/opengraph-image`).

## Rodando

```
pnpm install
pnpm bootstrap profile-gamer   # gera os envs públicos (Supabase) de web e mobile
pnpm dev:web                   # http://localhost:3000  ->  "Ver Dossiê Exemplo"
```

### STEAM_API_KEY (dona do site, não do visitante)

Quem visita o site não precisa de nada. A chave é **sua**, gratuita, e fica só no servidor:

1. Gere em https://steamcommunity.com/dev/apikey (no campo "Nome do domínio" use o domínio do site, ex. `profile-gamer.vercel.app`; é só informativo).
2. Local: crie `apps/web/.env.development.local` com `STEAM_API_KEY=...` (o `pnpm env` reescreve o `.env.local`, mas não esse arquivo).
3. Vercel: Project Settings → Environment Variables → `STEAM_API_KEY` (sem `NEXT_PUBLIC_`).

Sem a chave o app funciona com o demo e com a wishlist de qualquer perfil; biblioteca, horas e conquistas aparecem com um aviso.

### Requisito do perfil analisado

Steam → Editar perfil → Configurações de privacidade: **Meu perfil** e **Detalhes dos jogos** como **Público**, e desmarcar "Sempre manter meu tempo de jogo total privado". A página explica isso quando encontra um perfil privado.

## Credenciais e segurança

| Variável | Onde vive | Chega no navegador? |
|---|---|---|
| `SUPABASE_URL`, `SUPABASE_ANON_KEY` | `.env.defaults` / `.env` | Sim (públicas por design) |
| `STEAM_API_KEY` | `apps/web/.env.development.local` e Vercel | **Nunca** (só `lib/steam.ts`, que importa `server-only`) |
| `PROFILE_GAMER_BOT_EMAIL`, `PROFILE_GAMER_BOT_PASSWORD` | `apps/web/.env.development.local` e Vercel (Sensitive) | **Nunca** (só `lib/ai.ts`, que importa `server-only`) |
| `GEMINI_API_KEY` | secret da Edge Function `ai-gateway` | **Nunca** |
| `service_role` do Supabase | não use | **Nunca** |

- Nunca commite `.env*` reais (o `.gitignore` já bloqueia).
- O Supabase é compartilhado com outros apps: qualquer tabela futura deve usar o prefixo `profile_gamer_` e ter RLS por `auth.uid()`.
- O gateway de IA (`ai.ask()`) exige usuário logado e é compartilhado: não republicar sem combinar.

## No ar

- Endereço oficial: https://profilegamer.vercel.app (`NEXT_PUBLIC_SITE_URL` na Vercel, usado nos links e imagens de compartilhamento)
- Instalável como app (PWA): `app/manifest.ts`, ícones em `app/icon.svg`, `app/apple-icon.tsx` e `/icons/[size]`
- Guia "como achar meu perfil": `/como-encontrar`. A busca aceita link, apelido, SteamID64, SteamID3 e código de amigo.

## Leitura por IA (sem login do visitante)

O visitante não faz login. Quem chama o `ai-gateway` é o **servidor**, entrando no Supabase com uma
conta técnica do profile-gamer (`PROFILE_GAMER_BOT_EMAIL` / `PROFILE_GAMER_BOT_PASSWORD`).

- `packages/core/src/steam/ai.ts`: monta o resumo do dossiê (< 8000 caracteres), pede JSON e valida a resposta
  (recomendações que já estão na biblioteca são descartadas).
- `apps/web/src/lib/ai.ts`: login da conta técnica, cache na tabela `profile_gamer_ai_readings`
  (RLS por `auth.uid()`; 7 dias ou até o perfil mudar), limite de 5 leituras novas por IP/hora e 300 por dia no total.
- `POST /api/steam/ai { q }`: gera ou devolve do cache. A página do dossiê já mostra a leitura salva, então o link
  compartilhado leva a leitura junto.
- Sem as duas variáveis, a seção "Leitura da IA" não aparece.

Migrations: `supabase/migrations/20261210192331_profile_gamer_ai_readings.sql` (cache das leituras) e `20261211000000_profile_gamer_ai_hits.sql` (limite de leituras novas por visitante, hash diário do IP; sem a tabela, o limite cai para a memória da instância) e `20261211120000_profile_gamer_family_games.sql` (jogos da Família Steam importados pela própria pessoa).

## Vídeo do dossiê

Botão **Vídeo ▶** (barra de compartilhar). Gera um vídeo de ~20 s, vertical 1080×1920 (Reels/TikTok/Status) ou quadrado 1080×1080 (feed)
**no navegador do visitante**: as cenas são desenhadas num `<canvas>` (`src/lib/video.ts`) e gravadas com
`MediaRecorder` (MP4 quando o navegador suporta, senão WebM). Sem servidor de render e sem custo.
Se a leitura da IA já existe, o tipo de gamer entra no vídeo.

**Trilha sonora**: 11 trilhas próprias, compostas em código e sintetizadas no navegador com Web Audio
(`src/lib/soundtrack.ts`): Acampamento, Chefão, Neon, Jornada, Pixel, Pesadelo, Terror, Faroeste, Espacial,
Animada e Lo-fi. **A IA escolhe** a trilha quando a leitura existe (campo `soundtrack` da leitura, versão 2);
sem leitura, a sugestão sai das tags do jogo mais jogado (faroeste, espaço, fofo, terror) ou do gênero.
Dá para ouvir antes, trocar, ajustar o volume ou tirar o som. Sem arquivos de áudio nem música de terceiros.

**Compartilhar**: no celular, "Compartilhar vídeo" manda o arquivo direto para Instagram, TikTok, WhatsApp
etc.; no computador, baixa o MP4 e mostra o passo a passo para Reels/TikTok. Links prontos para WhatsApp,
Telegram, X, Threads, Bluesky, Facebook, Reddit e LinkedIn (`src/components/share/SocialShare.tsx`).

As capas da Steam passam por `/api/img?u=` (só hosts `*.steamstatic.com` e só bitmaps), para o canvas poder ser gravado.

## Conquistas e platinas

`getLibrary` lê as conquistas de cada jogo com estatísticas na comunidade (`has_community_visible_stats`,
inclusive com 0 min), até 500 jogos e com prazo total de 30 s. Falha passageira da Steam (429/timeout) é
tentada de novo e não fica em cache; se algum jogo ficar sem leitura, o dossiê avisa que a contagem de 100%
pode estar incompleta e não é guardado na CDN.

### Jogos da Família Steam

A chave de API não enxerga jogos jogados pela biblioteca de outro membro da família. Na Sala de Troféus, a
própria pessoa cola o `webapi_token` da sessão dela na Steam (página `pointssummary/ajaxgetasyncconfig`).
`POST /api/steam/family` confere que o token é da mesma conta do dossiê (claim `sub`), chama
`IFamilyGroupsService/GetFamilyGroupForUser` e `GetSharedLibraryApps` (API não documentada) e descarta o token:
ele não é salvo nem registrado. Ficam só appid, nome, minutos e última sessão em
`profile_gamer_family_games`; o dossiê junta esses jogos à biblioteca (com conquistas lidas pela chave do site).

## Validação (igual ao CI)

```
pnpm typecheck
NEXT_PUBLIC_SUPABASE_URL=http://localhost:54321 NEXT_PUBLIC_SUPABASE_ANON_KEY=ci-placeholder pnpm --filter web build
```

## Deploy na Vercel

```
cd apps/web && npx vercel link && cd ../..
pnpm vercel:env        # envia só as variáveis públicas
```
Root Directory = `apps/web`. Depois adicione no painel `STEAM_API_KEY`, `PROFILE_GAMER_BOT_EMAIL` e
`PROFILE_GAMER_BOT_PASSWORD` (as três como Sensitive) e, se quiser, `NEXT_PUBLIC_SITE_URL`.

## Próximos passos

- **CSP**: trocar `Content-Security-Policy-Report-Only` por `Content-Security-Policy` quando os relatórios em `/api/csp-report` estiverem limpos.

## Mobile

- Primeira vez: `cd apps/mobile && npx expo install --fix`.
- `pnpm dev:mobile` abre o Expo; a tela inicial mostra o dossiê demo calculado pelo mesmo `@app/core/steam`.
- O `.npmrc` usa `node-linker=hoisted` (necessário para o Metro com pnpm).
