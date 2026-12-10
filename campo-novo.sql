-- CAMPO NOVO: cria no banco o lugar para guardar um dado a mais.
-- Copie tudo, cole no SQL Editor do Supabase e clique em Run.
-- Não mexe nos modelos já cadastrados: neles, o campo novo fica vazio.
-- O nome da coluna tem de ser igual ao de "coluna", no config.js.

alter table public.modelos add column if not exists fundamento text;

notify pgrst, 'reload schema';
