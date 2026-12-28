-- JJ Motos — pedido de compra guardado no banco (aparece no celular e no computador)
-- Rodar uma vez no Supabase (OFICINA): SQL Editor › New query › colar tudo › Run.
-- Pode rodar de novo sem problema.

create table if not exists public.pedidos (
  id            uuid primary key default gen_random_uuid(),
  status        text not null default 'aberto' check (status in ('aberto', 'recebido', 'cotacao')),
  fornecedor    text,
  observacao    text,
  itens         jsonb not null default '[]'::jsonb,   -- [{peca_id, nome, detalhe, quantidade, custo}]
  usuario       text default (auth.jwt() ->> 'email'),
  criado_em     timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  recebido_em   timestamptz
);
create index if not exists pedidos_status on public.pedidos (status, atualizado_em desc);

alter table public.pedidos enable row level security;
drop policy if exists "oficina" on public.pedidos;
create policy "oficina" on public.pedidos for all to authenticated
  using (public.jj_membro()) with check (public.jj_membro());
grant select, insert, update, delete on public.pedidos to authenticated;
revoke all on public.pedidos from anon;

notify pgrst, 'reload schema';

-- conferência: deve mostrar pedidos = 0 (tabela criada e vazia)
select count(*) as pedidos from public.pedidos;
