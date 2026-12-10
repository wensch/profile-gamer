-- Cache das leituras de IA do profile-gamer.
-- Quem lê e escreve é só a conta técnica do servidor (login por e-mail/senha
-- guardado nas variáveis de servidor da Vercel). Visitantes não acessam a tabela:
-- o site entrega o resultado pela própria API.

create table if not exists public.profile_gamer_ai_readings (
  steam_id    text        not null,
  owner_id    uuid        not null default auth.uid() references auth.users (id) on delete cascade,
  input_hash  text        not null,
  reading     jsonb       not null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  primary key (owner_id, steam_id)
);

create index if not exists profile_gamer_ai_readings_updated_idx
  on public.profile_gamer_ai_readings (owner_id, updated_at desc);

alter table public.profile_gamer_ai_readings enable row level security;

create policy "profile_gamer_ai_readings_select_own"
  on public.profile_gamer_ai_readings for select to authenticated
  using (owner_id = (select auth.uid()));

create policy "profile_gamer_ai_readings_insert_own"
  on public.profile_gamer_ai_readings for insert to authenticated
  with check (owner_id = (select auth.uid()));

create policy "profile_gamer_ai_readings_update_own"
  on public.profile_gamer_ai_readings for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));
