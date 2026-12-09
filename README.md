# JJ Motos — Estoque de Peças

App da oficina JJ Motos (Jeferson e Joãozinho): entrada e saída de peças, estoque
mínimo com relatório de reposição, saída por cliente, peças procuradas e relatórios
de estoque, faltas e lucro. Funciona no celular (instala como aplicativo) e no
computador (painel com menu lateral).

- Endereço: https://teccelia2001-ux.github.io/jj-motos/
- Banco: Supabase, projeto **OFICINA** (sa-east-1). Endereço e chave publishable
  ficam no objeto `SERVIDOR` do `app.js`.
- Publicação: GitHub Pages a partir da `main`. Só o push muda o que está no ar.

## Montar o banco (uma vez)

1. Supabase → SQL Editor → New query → colar `supabase/01-banco-jj-motos.sql` → Run.
2. Authentication → Sign In / Providers → Email: desligar **Confirm email**.
3. Authentication → Users → Add user → Create new user, para cada pessoa:
   e-mail `jeferson@jjmotos.app`, `joaozinho@jjmotos.app` (no app entra só com
   `jeferson` / `joaozinho`), com a senha que quiser e **Auto Confirm User** marcado.
4. Depois de criar as contas, desligar **Allow new users to sign up**.

## Regras que ficam no banco

- O saldo e o custo médio da peça mudam só por gatilho em `movimentos`
  (entrada soma e refaz o custo médio, saída baixa, ajuste troca pelo contado).
- Saída sem estoque é recusada; uma venda grava tudo ou nada (`jj_registrar_venda`).
- Cancelar venda devolve as peças (`jj_cancelar_venda`); apagar uma entrada desfaz o saldo.
- Peça procurada repetida soma "vezes" em vez de duplicar (`jj_registrar_procura`).

`?teste` no endereço abre o botão de modo teste (dados só no aparelho, sem banco).
