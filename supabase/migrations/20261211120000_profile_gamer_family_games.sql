-- Jogos que a pessoa jogou pela Família Steam (biblioteca de outro membro).
-- A Steam não entrega essa lista para a chave de API: a própria pessoa importa uma vez com o
-- token da sessão dela na Steam, que o servidor usa e descarta (o token NÃO é guardado).
-- Aqui fica só o resultado: appid, nome, minutos jogados e última vez jogada.
-- Quem lê e escreve é só a conta técnica do servidor (auth.uid()); visitantes não acessam.

create table if not exists public.profile_gamer_family_games (
  steam_id    text        not null check (steam_id ~ '^[0-9]{17}$'),
  owner_id    uuid        not null default auth.uid() references auth.users (id) on delete cascade,
  games       jsonb       not null default '[]'::jsonb,
  updated_at  timestamptz not null default now(),
  primary key (owner_id, steam_id)
);

alter table public.profile_gamer_family_games enable row level security;

create policy "profile_gamer_family_games_select_own"
  on public.profile_gamer_family_games for select to authenticated
  using (owner_id = (select auth.uid()));

create policy "profile_gamer_family_games_insert_own"
  on public.profile_gamer_family_games for insert to authenticated
  with check (owner_id = (select auth.uid()));

create policy "profile_gamer_family_games_update_own"
  on public.profile_gamer_family_games for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

create policy "profile_gamer_family_games_delete_own"
  on public.profile_gamer_family_games for delete to authenticated
  using (owner_id = (select auth.uid()));
