-- BIBLIOTECA DE MODELOS: cria a tabela, o lugar dos arquivos e as regras de acesso.
-- Copie tudo, cole no SQL Editor do Supabase e clique em Run.
-- Pode rodar mais de uma vez: nada do que já foi cadastrado se perde.

-- 1. A tabela (a "planilha" onde ficam os modelos)
create table if not exists public.modelos (
  id         uuid primary key default gen_random_uuid(),
  titulo     text not null check (titulo ~ '\S' and char_length(titulo) <= 200),
  area       text not null check (area ~ '\S'),
  tipo       text not null check (tipo ~ '\S'),
  link       text not null check (link ~ '^https://\S+$'),
  criado_em  timestamptz not null default now(),
  criado_por uuid default auth.uid()
);

-- Nome original do arquivo enviado do computador (vazio quando é só um link)
alter table public.modelos add column if not exists arquivo_nome text;

-- 2. Liga a proteção por linha: sem regra que permita, ninguém acessa
alter table public.modelos enable row level security;

-- 3. Permissões: visitante (anon) não recebe nenhuma;
--    quem fez login (authenticated) lê, cadastra e corrige, mas não apaga
revoke all on table public.modelos from anon, authenticated;
grant select, insert, update on table public.modelos to authenticated;

-- 4. As regras, criadas só se ainda não existirem
do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'public'
                 and tablename = 'modelos' and policyname = 'equipe le') then
    create policy "equipe le" on public.modelos
      for select to authenticated
      using ((select auth.uid()) is not null);
  end if;

  if not exists (select 1 from pg_policies where schemaname = 'public'
                 and tablename = 'modelos' and policyname = 'equipe cadastra') then
    create policy "equipe cadastra" on public.modelos
      for insert to authenticated
      with check (criado_por = (select auth.uid()));
  end if;

  if not exists (select 1 from pg_policies where schemaname = 'public'
                 and tablename = 'modelos' and policyname = 'equipe corrige') then
    create policy "equipe corrige" on public.modelos
      for update to authenticated
      using ((select auth.uid()) is not null)
      with check ((select auth.uid()) is not null);
  end if;
end $$;

-- 5. O lugar dos arquivos enviados: fechado ao público, só Word, PDF e ODT, até 10 MB
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('modelos', 'modelos', false, 10485760, array[
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.oasis.opendocument.text'
])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- 6. Regras dos arquivos: quem fez login envia e abre. Não há regra para
--    substituir nem para apagar, então ninguém faz isso pelo site.
do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'storage'
                 and tablename = 'objects' and policyname = 'equipe abre arquivos') then
    create policy "equipe abre arquivos" on storage.objects
      for select to authenticated
      using (bucket_id = 'modelos');
  end if;

  if not exists (select 1 from pg_policies where schemaname = 'storage'
                 and tablename = 'objects' and policyname = 'equipe envia arquivos') then
    create policy "equipe envia arquivos" on storage.objects
      for insert to authenticated
      with check (bucket_id = 'modelos' and name ~ '^[0-9a-f-]{36}\.(doc|docx|pdf|odt)$');
  end if;
end $$;

-- 7. Avisa o Supabase de que a tabela existe
notify pgrst, 'reload schema';
