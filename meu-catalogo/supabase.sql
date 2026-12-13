-- Execute uma vez no Supabase: SQL Editor > New query > Run
-- Cria a coluna que guarda a foto de perfil (cliente e fornecedor).
alter table public.perfis add column if not exists foto_url text;
