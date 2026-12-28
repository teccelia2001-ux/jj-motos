-- JJ Motos — cotação de preços guardada no banco (aparece no celular e no computador)
-- Deixa a tabela pedidos aceitar o status "cotacao". Não apaga nem muda nenhum pedido.
-- Rodar uma vez no Supabase (OFICINA): SQL Editor › New query › colar tudo › Run.
-- Pode rodar de novo sem problema.

alter table public.pedidos drop constraint if exists pedidos_status_check;
alter table public.pedidos add constraint pedidos_status_check check (status in ('aberto', 'recebido', 'cotacao'));

-- conferência: deve mostrar cotacao_liberada = true
select pg_get_constraintdef(oid) like '%cotacao%' as cotacao_liberada
from pg_constraint where conrelid = 'public.pedidos'::regclass and conname = 'pedidos_status_check';
