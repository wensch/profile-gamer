-- Exemplo. No projeto Supabase compartilhado (sandbox), prefixe as tabelas com o
-- nome do app (ex.: meuapp_notes) para dois apps não colidirem.
create table if not exists public.example_notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now()
);

alter table public.example_notes enable row level security;

create policy "dono lê suas notas" on public.example_notes
  for select using (auth.uid() = user_id);
create policy "dono cria suas notas" on public.example_notes
  for insert with check (auth.uid() = user_id);
create policy "dono altera suas notas" on public.example_notes
  for update using (auth.uid() = user_id);
create policy "dono apaga suas notas" on public.example_notes
  for delete using (auth.uid() = user_id);
