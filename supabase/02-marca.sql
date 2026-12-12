-- JJ Motos — campo Marca da peça (12/12/2026)
-- Rodar uma vez no Supabase: SQL Editor › New query › colar › Run.
-- Pode rodar de novo sem problema.
alter table public.pecas add column if not exists marca text;

-- avisa a API do Supabase que a tabela mudou (senão ela demora a enxergar a coluna)
notify pgrst, 'reload schema';
