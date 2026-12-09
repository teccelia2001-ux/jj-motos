# JJ Motos — Estoque de Peças

App da oficina JJ Motos (Jeferson e Joãozinho): entrada e saída de peças, estoque
mínimo com relatório de reposição, saída por cliente, peças procuradas e relatórios
de estoque, faltas e lucro. Funciona no celular (instala como aplicativo) e no
computador (painel com menu lateral).

- Endereço: https://teccelia2001-ux.github.io/jj-motos/
- Banco: Supabase, projeto **OFICINA** (`nkkgrxykcqkbbnibeswr`, sa-east-1). Endereço e chave publishable ficam no objeto
  `SERVIDOR` do `app.js`.
- Publicação: GitHub Pages a partir da `main`. Só o push muda o que está no ar.

## Montar o banco (uma vez)

Quem protege a oficina é a lista `jj_usuarios`: mesmo que alguém crie uma conta
no projeto, sem estar na lista não vê nem grava nada.

1. Authentication → Users → Add user → Create new user, para cada pessoa:
   `jeferson@jjmotos.app` e `joaozinho@jjmotos.app`, com a senha que quiser e
   **Auto Confirm User** marcado. No app entra só com `jeferson` / `joaozinho`.
2. SQL Editor → New query → colar `supabase/01-banco-jj-motos.sql` → Run.
   O resultado no fim lista os e-mails com acesso.
3. Pessoa nova: criar a conta como no passo 1, trocar os e-mails no `insert` do
   fim do SQL e rodar só esse trecho.

## Regras que ficam no banco

- O saldo e o custo médio da peça mudam só por gatilho em `movimentos`
  (entrada soma e refaz o custo médio, saída baixa, ajuste troca pelo contado).
- Saída sem estoque é recusada; uma venda grava tudo ou nada (`jj_registrar_venda`).
- Cancelar venda devolve as peças (`jj_cancelar_venda`); apagar uma entrada desfaz o saldo.
- Peça procurada repetida soma "vezes" em vez de duplicar (`jj_registrar_procura`).

`?teste` no endereço abre o botão de modo teste (dados só no aparelho, sem banco).
