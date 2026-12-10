-- Limite de leituras novas de IA por visitante, valendo para todas as instâncias da Vercel
-- (antes ficava na memória de cada instância e zerava a cada deploy/escala).
-- Guarda só um hash curto do IP, que muda todo dia; linhas com mais de 1 dia são apagadas
-- pelo próprio servidor. Quem lê e escreve é só a conta técnica (auth.uid()).

create table if not exists public.profile_gamer_ai_hits (
  id          bigint generated always as identity primary key,
  owner_id    uuid        not null default auth.uid() references auth.users (id) on delete cascade,
  ip_hash     text        not null check (char_length(ip_hash) <= 64),
  created_at  timestamptz not null default now()
);

create index if not exists profile_gamer_ai_hits_lookup_idx
  on public.profile_gamer_ai_hits (owner_id, ip_hash, created_at desc);

alter table public.profile_gamer_ai_hits enable row level security;

create policy "profile_gamer_ai_hits_select_own"
  on public.profile_gamer_ai_hits for select to authenticated
  using (owner_id = (select auth.uid()));

create policy "profile_gamer_ai_hits_insert_own"
  on public.profile_gamer_ai_hits for insert to authenticated
  with check (owner_id = (select auth.uid()));

create policy "profile_gamer_ai_hits_delete_own"
  on public.profile_gamer_ai_hits for delete to authenticated
  using (owner_id = (select auth.uid()));
