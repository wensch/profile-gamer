-- Jogos da Família Steam já vistos em cada perfil.
-- A Steam só mostra os jogos da família jogados nas últimas 2 semanas. Cada vez que um aparece,
-- o servidor guarda aqui (appid, minutos totais, quando viu), para ele continuar no dossiê depois.
-- Só dados públicos da Steam; quem lê e escreve é só a conta técnica do servidor (auth.uid()).

create table if not exists public.profile_gamer_family_seen (
  owner_id   uuid        not null default auth.uid() references auth.users (id) on delete cascade,
  steam_id   text        not null check (steam_id ~ '^[0-9]{17}$'),
  app_id     integer     not null check (app_id > 0),
  minutes    integer     not null check (minutes >= 0),
  last_seen  timestamptz not null default now(),
  primary key (owner_id, steam_id, app_id)
);

alter table public.profile_gamer_family_seen enable row level security;

create policy "profile_gamer_family_seen_select_own"
  on public.profile_gamer_family_seen for select to authenticated
  using (owner_id = (select auth.uid()));

create policy "profile_gamer_family_seen_insert_own"
  on public.profile_gamer_family_seen for insert to authenticated
  with check (owner_id = (select auth.uid()));

create policy "profile_gamer_family_seen_update_own"
  on public.profile_gamer_family_seen for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));
