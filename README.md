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

1. A conta do administrador (`jeferson20020701@gmail.com`) é criada em
   Authentication → Users, com Auto Confirm.
2. SQL Editor → New query → colar `supabase/01-banco-jj-motos.sql` → Run.
   O resultado no fim mostra o administrador.
3. O resto é pelo app, menu **Usuários** (só aparece para administrador): criar
   usuário (login curto, como `joaozinho`, vira `joaozinho@jjmotos.app` já
   confirmado), trocar senha, mudar papel e remover acesso. Só o administrador
   troca senhas, inclusive a própria, nessa tela.

Papéis: **administrador** gerencia usuários; **usuário** lança e consulta. O banco
não deixa a oficina ficar sem administrador nem o administrador se remover.

## Regras que ficam no banco

- O saldo e o custo médio da peça mudam só por gatilho em `movimentos`
  (entrada soma e refaz o custo médio, saída baixa, ajuste troca pelo contado).
- Saída sem estoque é recusada; uma venda grava tudo ou nada (`jj_registrar_venda`).
- Cancelar venda devolve as peças (`jj_cancelar_venda`); apagar uma entrada desfaz o saldo.
- Peça procurada repetida soma "vezes" em vez de duplicar (`jj_registrar_procura`).

`?teste` no endereço abre o botão de modo teste (dados só no aparelho, sem banco).
