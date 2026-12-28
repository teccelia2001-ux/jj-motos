/* JJ Motos — estoque de peças da oficina.
   Uma página só: no celular é o balcão (entrada, saída, procuradas); no
   computador é o painel com relatórios. Os dados ficam no Supabase; o saldo
   das peças é calculado pelo banco (supabase/01-banco-jj-motos.sql), nunca aqui. */
(() => {
"use strict";

// ---------- Banco ----------
// Endereço e chave publishable do projeto Supabase "OFICINA". A chave pode
// ficar no site: quem protege os dados é a RLS, que só libera quem está na
// tabela jj_usuarios (estar logado não basta).
const SERVIDOR = {
  url: "https://nkkgrxykcqkbbnibeswr.supabase.co",
  chave: "sb_publishable_YVyfmozqs_zvrNUaIAkITA_3JADpsjM",
};
// Versão do app: aumentar a cada publicação (e o VERSAO do sw.js junto).
const VERSAO_APP = 22;
const DOMINIO = "jjmotos.app";            // usuário "jeferson" vira jeferson@jjmotos.app
const CHAVE_SESSAO = "jjmotos.sessao.v1";
const CHAVE_TESTE = "jjmotos.teste.v1";
const configurado = /^https:\/\/.+\.supabase\.co$/.test(SERVIDOR.url) && SERVIDOR.chave.length > 20;
const testeLiberado = !configurado || new URLSearchParams(location.search).has("teste");

// ---------- Utilidades ----------
const $ = id => document.getElementById(id);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const brl = v => Number(v || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const qt = v => Number(v || 0).toLocaleString("pt-BR", { maximumFractionDigits: 2 });
const pct = v => (isFinite(v) ? (v * 100).toLocaleString("pt-BR", { maximumFractionDigits: 1 }) + "%" : "—");
const num = s => {
  if (typeof s === "number") return s;
  let t = String(s ?? "").trim().replace(/\s|R\$/g, "");
  if (t.includes(",")) t = t.replace(/\./g, "").replace(",", ".");
  const n = parseFloat(t);
  return isFinite(n) ? n : 0;
};
const r2 = n => Math.round(n * 100) / 100;
const vNum = v => (v ? String(r2(Number(v))).replace(".", ",") : "");     // número para campo digitável
const sobreCusto = (venda, custo) => (custo > 0 ? (venda - custo) / custo : NaN);
const isoLocal = d => { const z = new Date(d.getTime() - d.getTimezoneOffset() * 60000); return z.toISOString().slice(0, 10); };
const hoje = () => isoLocal(new Date());
const fmtData = iso => (iso ? iso.slice(0, 10).split("-").reverse().join("/") : "");
const fmtHora = ts => (ts ? new Date(ts).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) : "");
const norm = s => String(s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, c => { const r = Math.random() * 16 | 0; return (c === "x" ? r : (r & 3 | 8)).toString(16); }));
const fone = t => String(t || "").replace(/\D/g, "");
const linkZap = (tel, texto) => { let n = fone(tel); if (!n) return ""; if (n.length <= 11) n = "55" + n; return "https://wa.me/" + n + "?text=" + encodeURIComponent(texto); };
const ler = k => { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch { return null; } };
const gravar = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };

const UNIDADES = ["un", "par", "jogo", "kit", "litro", "metro"];
const FORMAS = ["Pix", "Dinheiro", "Cartão débito", "Cartão crédito", "Fiado / a prazo"];

// ---------- Ícones ----------
const P = {
  painel: '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
  entrada: '<path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/>',
  saida: '<path d="M12 15V3"/><path d="m7 8 5-5 5 5"/><path d="M5 21h14"/>',
  procura: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/><path d="M11 8v3"/><path d="M11 14h.01"/>',
  caixa: '<path d="M21 8 12 3 3 8v8l9 5 9-5z"/><path d="m3 8 9 5 9-5"/><path d="M12 13v8"/>',
  cliente: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>',
  relatorio: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6"/><path d="M8 17v-3"/><path d="M12 17v-6"/><path d="M16 17v-2"/>',
  mais: '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',
  mais2: '<path d="M12 5v14M5 12h14"/>',
  imprimir: '<path d="M6 9V3h12v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M6 14h12v7H6z"/>',
  excel: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6"/><path d="m9 12 6 6M15 12l-6 6"/>',
  lixo: '<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M6 6l1 15h10l1-15"/>',
  zap: '<path d="M21 12a9 9 0 0 1-13.5 7.8L3 21l1.3-4.4A9 9 0 1 1 21 12z"/>',
  lua: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
  sair: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>',
  usuarios: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.5 3-5.5 6.5-5.5s6.5 2 6.5 5.5"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7"/><path d="M18 14.7c2.2.6 3.5 2.4 3.5 5.3"/>',
  preco: '<path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z"/><circle cx="7.5" cy="7.5" r="1.5"/>',
  atualizar: '<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/>',
  pdf: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6"/><path d="M12 12v6"/><path d="m9 15 3 3 3-3"/>',
  pedido: '<circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M3 3h2l2.6 12.4a2 2 0 0 0 2 1.6h7.8a2 2 0 0 0 2-1.6L21 7H6"/>',
  chave: '<circle cx="8" cy="15" r="4"/><path d="m10.8 12.2 9.2-9.2"/><path d="m17 6 3 3"/><path d="m14 9 2 2"/>',
};
const ic = (n, s = 19) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${P[n]}</svg>`;

// ---------- Estado ----------
const S = { pecas: [], clientes: [], vendas: [], movimentos: [], procuradas: [], pedidos: [], carregado: false, usuario: "", papel: "usuario", usuarios: null };
const UI = {
  pagina: "painel",
  entrada: { peca_id: null, quantidade: "", custo_unit: "", preco_venda: "", marca: "", precoDe: null, fornecedor: "", data: hoje(), observacao: "" },
  saida: { cliente_id: null, cliente_nome: "", telefone: "", moto: "", itens: [], peca_id: null, quantidade: "1", preco_unit: "", mao_de_obra: "", desconto: "", forma: "Pix", data: hoje(), observacao: "" },
  procura: { descricao: "", aplicacao: "", quantidade: "1", cliente: "", telefone: "", observacao: "" },
  procFiltro: "pendente",
  pecasFiltro: "todas", pecasBusca: "",
  pedidoAba: "pedido", cotBusca: "", cotRolagem: 0,
  clientesBusca: "",
  mesPainel: hoje().slice(0, 7),
  precos: { busca: "", novos: {}, acrescimo: "" },
  rel: { tipo: "reposicao", de: "", ate: "", periodo: "mes", status: "pendente", tipoMov: "", cliente: "" },
};
let B = null;           // banco em uso (remoto ou de teste)

const pecaPorId = id => S.pecas.find(p => p.id === id);
const ativas = () => S.pecas.filter(p => p.ativo !== false);
const precisaRepor = p => p.ativo !== false && Number(p.estoque_minimo) > 0 && Number(p.estoque) <= Number(p.estoque_minimo);
const zerada = p => p.ativo !== false && Number(p.estoque) <= 0;
const sugestao = p => Math.max(Math.ceil(Number(p.estoque_minimo) * 2 - Number(p.estoque)), 1);
const vendasValidas = () => S.vendas.filter(v => !v.cancelada);
const totalVenda = v => Number(v.total_pecas) + Number(v.mao_de_obra) - Number(v.desconto);
const lucroVenda = v => Number(v.total_pecas) - Number(v.custo_pecas) + Number(v.mao_de_obra) - Number(v.desconto);

// ---------- Banco remoto (Supabase por fetch, sem biblioteca) ----------
let sessao = ler(CHAVE_SESSAO);
function guardarSessao(j) {
  sessao = { access: j.access_token, refresh: j.refresh_token, expira: Date.now() + (j.expires_in || 3600) * 1000,
    email: j.user ? j.user.email : sessao && sessao.email };
  gravar(CHAVE_SESSAO, sessao);
}
async function auth(caminho, corpo) {
  const r = await fetch(SERVIDOR.url + "/auth/v1/" + caminho, { method: "POST",
    headers: { apikey: SERVIDOR.chave, "Content-Type": "application/json" }, body: JSON.stringify(corpo) });
  let j = {}; try { j = await r.json(); } catch {}
  return { ok: r.ok, j };
}
async function token() {
  if (!sessao) return null;
  if (sessao.expira - Date.now() > 60000) return sessao.access;
  const { ok, j } = await auth("token?grant_type=refresh_token", { refresh_token: sessao.refresh });
  if (!ok || !j.access_token) { if (j && (j.error || j.error_code)) sair(); return null; }
  guardarSessao(j);
  return sessao.access;
}
async function rest(metodo, caminho, corpo, extra) {
  const tk = await token();
  if (!tk) throw new Error("Sua sessão terminou. Entre de novo.");
  const h = Object.assign({ apikey: SERVIDOR.chave, Authorization: "Bearer " + tk, "Content-Type": "application/json" }, extra || {});
  let r;
  try { r = await fetch(SERVIDOR.url + "/rest/v1/" + caminho, { method: metodo, headers: h, body: corpo ? JSON.stringify(corpo) : undefined }); }
  catch { throw new Error(navigator.onLine === false ? "Sem internet. Conecte-se e tente de novo." : "Não consegui falar com o banco. Tente de novo."); }
  if (r.status === 401) { sair(); throw new Error("Sua sessão terminou. Entre de novo."); }
  let j = null; try { j = r.status === 204 ? null : await r.json(); } catch {}
  if (!r.ok) throw new Error((j && (j.message || j.hint)) || "O banco recusou (" + r.status + ").");
  return j;
}
async function todos(tabela, ordem) {
  const saida = []; const pag = 1000;
  for (let i = 0; ; i += pag) {
    const linhas = await rest("GET", tabela + "?select=*&order=" + ordem, null, { "Range-Unit": "items", Range: i + "-" + (i + pag - 1) });
    saida.push(...(linhas || []));
    if (!linhas || linhas.length < pag) break;
  }
  return saida;
}
let faltaColunaMarca = false;
const erroMarca = e => /marca/i.test(e && e.message || "") && /column|coluna|schema/i.test(e.message);
async function semMarcaSeFaltar(t, o, fn) {
  if (t !== "pecas" || !("marca" in o)) return fn(o);
  if (faltaColunaMarca) { const c = Object.assign({}, o); delete c.marca; return fn(c); }
  try { return await fn(o); }
  catch (e) {
    if (!erroMarca(e)) throw e;
    faltaColunaMarca = true; const c = Object.assign({}, o); delete c.marca;
    setTimeout(() => toast("A marca não foi gravada: falta rodar o SQL da marca no Supabase (supabase/02-marca.sql).", true, 7000), 400);
    return fn(c);
  }
}
const Remoto = {
  async carregar() {
    const [pecas, clientes, vendas, movimentos, procuradas] = await Promise.all([
      todos("pecas", "nome.asc"), todos("clientes", "nome.asc"), todos("vendas", "criado_em.desc"),
      todos("movimentos", "criado_em.desc"), todos("procuradas", "criado_em.desc")]);
    let pedidos = [];
    try { pedidos = await todos("pedidos", "atualizado_em.desc"); pedidoNoBanco = true; }
    catch (e) { pedidoNoBanco = false; }   // falta rodar supabase/06-pedidos.sql: o pedido fica no aparelho
    return { pecas, clientes, vendas, movimentos, procuradas, pedidos };
  },
  async inserir(t, o) { return semMarcaSeFaltar(t, o, async x => (await rest("POST", t, x, { Prefer: "return=representation" }))[0]); },
  async atualizar(t, id, patch) { return semMarcaSeFaltar(t, patch, async x => (await rest("PATCH", t + "?id=eq." + encodeURIComponent(id), x, { Prefer: "return=representation" }))[0]); },
  async excluir(t, id) { await rest("DELETE", t + "?id=eq." + encodeURIComponent(id)); },
  async rpc(nome, args) { return rest("POST", "rpc/" + nome, args); },
};

// ---------- Banco de teste (só neste aparelho; imita as regras do SQL) ----------
const Local = (() => {
  let db = ler(CHAVE_TESTE) || { pecas: [], clientes: [], vendas: [], movimentos: [], procuradas: [], seq: 0 };
  db.pedidos = db.pedidos || [];
  const salvar = () => { if (!gravar(CHAVE_TESTE, db)) throw new Error("Sem espaço para guardar o teste neste aparelho."); };
  const agora = () => new Date().toISOString();
  const padrao = {
    pecas: () => ({ marca: null, aplicacao: null, categoria: "Geral", unidade: "un", localizacao: null, estoque: 0, estoque_minimo: 0, custo: 0, preco_venda: 0, ativo: true, atualizado_em: agora() }),
    clientes: () => ({ telefone: null, moto: null, placa: null, observacao: null }),
    vendas: () => ({ numero: ++db.seq, data: hoje(), total_pecas: 0, custo_pecas: 0, mao_de_obra: 0, desconto: 0, forma_pagamento: "Pix", observacao: null, cancelada: false, itens: [], usuario: S.usuario }),
    movimentos: () => ({ custo_unit: 0, preco_unit: 0, venda_id: null, cliente_nome: null, fornecedor: null, observacao: null, data: hoje(), usuario: S.usuario }),
    pedidos: () => ({ status: "aberto", fornecedor: null, observacao: null, itens: [], recebido_em: null, atualizado_em: agora(), usuario: S.usuario }),
    procuradas: () => ({ aplicacao: null, quantidade: 1, vezes: 1, cliente: null, telefone: null, observacao: null, status: "pendente", peca_id: null, data: hoje(), ultima_procura: hoje(), usuario: S.usuario }),
  };
  function aplicaMov(m) {
    const p = db.pecas.find(x => x.id === m.peca_id);
    if (!p) throw new Error("Peça não encontrada");
    m.peca_nome = p.nome; m.saldo_antes = p.estoque; m.quantidade = Number(m.quantidade);
    let novo;
    if (m.tipo === "entrada") {
      if (m.quantidade <= 0) throw new Error("Quantidade precisa ser maior que zero");
      novo = p.estoque + m.quantidade;
      if (Number(m.custo_unit) > 0) p.custo = r2((Math.max(p.estoque, 0) * p.custo + m.quantidade * m.custo_unit) / (Math.max(p.estoque, 0) + m.quantidade));
      else m.custo_unit = p.custo;
    } else if (m.tipo === "saida") {
      if (m.quantidade <= 0) throw new Error("Quantidade precisa ser maior que zero");
      if (p.estoque < m.quantidade) throw new Error(`Estoque insuficiente de "${p.nome}": tem ${p.estoque} e a saída pede ${m.quantidade}`);
      novo = p.estoque - m.quantidade; m.custo_unit = p.custo;
    } else { novo = m.quantidade; m.custo_unit = p.custo; }
    m.saldo_depois = novo; p.estoque = r2(novo); p.atualizado_em = agora();
  }
  function desfazMov(m) {
    const p = db.pecas.find(x => x.id === m.peca_id); if (!p) return;
    if (m.tipo === "entrada") p.estoque = r2(p.estoque - m.quantidade);
    else if (m.tipo === "saida") p.estoque = r2(p.estoque + m.quantidade);
    else p.estoque = m.saldo_antes ?? p.estoque;
  }
  function inserirSem(t, o) {
    const row = Object.assign(padrao[t](), o, { id: uuid(), criado_em: agora() });
    if (t === "movimentos") aplicaMov(row);
    db[t].unshift(row);
    return row;
  }
  const clone = o => JSON.parse(JSON.stringify(o));
  return {
    async carregar() { const c = clone(db); c.pecas.sort((a, b) => a.nome.localeCompare(b.nome)); c.clientes.sort((a, b) => a.nome.localeCompare(b.nome)); return c; },
    async inserir(t, o) { const antes = clone(db); try { const r = inserirSem(t, o); salvar(); return clone(r); } catch (e) { db = antes; throw e; } },
    async atualizar(t, id, patch) { const r = db[t].find(x => x.id === id); Object.assign(r, patch); salvar(); return clone(r); },
    async excluir(t, id) { const r = db[t].find(x => x.id === id); if (t === "movimentos" && r) desfazMov(r); db[t] = db[t].filter(x => x.id !== id); salvar(); },
    async rpc(nome, a) {
      const antes = clone(db);
      try {
        let res = null;
        if (nome === "jj_registrar_venda") {
          if (!String(a.p_cliente_nome || "").trim()) throw new Error("Informe o cliente");
          if (!a.p_itens || !a.p_itens.length) throw new Error("Inclua ao menos uma peça");
          let cid = a.p_cliente_id;
          if (!cid) cid = inserirSem("clientes", { nome: a.p_cliente_nome.trim(), telefone: a.p_telefone || null, moto: a.p_moto || null }).id;
          const v = inserirSem("vendas", { cliente_id: cid, cliente_nome: a.p_cliente_nome.trim(), data: a.p_data || hoje(), mao_de_obra: a.p_mao_de_obra || 0, desconto: a.p_desconto || 0, forma_pagamento: a.p_forma || "Pix", observacao: a.p_observacao || null });
          let tot = 0, cus = 0; const itens = [];
          for (const it of a.p_itens) {
            const m = inserirSem("movimentos", { peca_id: it.peca_id, tipo: "saida", quantidade: it.quantidade, preco_unit: it.preco_unit, venda_id: v.id, cliente_nome: v.cliente_nome, data: v.data });
            tot += m.quantidade * m.preco_unit; cus += m.quantidade * m.custo_unit;
            itens.push({ peca_id: m.peca_id, peca_nome: m.peca_nome, quantidade: m.quantidade, preco_unit: m.preco_unit, custo_unit: m.custo_unit });
          }
          v.total_pecas = r2(tot); v.custo_pecas = r2(cus); v.itens = itens; res = v.id;
        } else if (nome === "jj_cancelar_venda") {
          db.movimentos.filter(m => m.venda_id === a.p_venda).forEach(desfazMov);
          db.movimentos = db.movimentos.filter(m => m.venda_id !== a.p_venda);
          db.vendas.find(v => v.id === a.p_venda).cancelada = true;
        } else if (nome === "jj_eu") {
          res = [{ nome: "teste", papel: "admin", email: "teste@jjmotos.app" }];
        } else if (nome.startsWith("jj_") && nome.endsWith("usuario") || nome === "jj_listar_usuarios") {
          db.usuarios = db.usuarios || [{ user_id: "teste", nome: "teste", email: "teste@jjmotos.app", papel: "admin", criado_em: agora(), ultimo_acesso: agora() }];
          const u = db.usuarios.find(x => x.user_id === a.p_user);
          if (nome === "jj_listar_usuarios") res = clone(db.usuarios);
          else if (nome === "jj_criar_usuario") {
            let e = String(a.p_usuario || "").trim().toLowerCase(); if (!e) throw new Error("Informe o usuário");
            if (!e.includes("@")) { if (!/^[a-z0-9._-]+$/.test(e)) throw new Error("Usuário só pode ter letras sem acento, números, ponto e traço"); e += "@jjmotos.app"; }
            if (db.usuarios.some(x => x.email === e)) throw new Error("Esse usuário já tem acesso");
            if (String(a.p_senha || "").length < 6) throw new Error("A senha precisa ter pelo menos 6 caracteres");
            res = uuid(); db.usuarios.push({ user_id: res, nome: a.p_nome || e.split("@")[0], email: e, papel: a.p_papel, criado_em: agora(), ultimo_acesso: null });
          } else if (nome === "jj_alterar_usuario") {
            if (a.p_papel !== "admin" && !db.usuarios.some(x => x.papel === "admin" && x.user_id !== a.p_user)) throw new Error("A oficina precisa de pelo menos um administrador");
            u.nome = a.p_nome; u.papel = a.p_papel;
          } else if (nome === "jj_trocar_senha_usuario") { if (String(a.p_senha || "").length < 6) throw new Error("A senha precisa ter pelo menos 6 caracteres"); }
          else if (nome === "jj_remover_usuario") {
            if (a.p_user === "teste") throw new Error("Você não pode remover o seu próprio acesso");
            db.usuarios = db.usuarios.filter(x => x.user_id !== a.p_user);
          }
        } else if (nome === "jj_registrar_procura") {
          const d = String(a.p_descricao || "").trim(); if (!d) throw new Error("Descreva a peça procurada");
          const ex = db.procuradas.find(p => p.status === "pendente" && norm(p.descricao) === norm(d) && norm(p.aplicacao) === norm(a.p_aplicacao));
          if (ex) {
            ex.vezes++; ex.quantidade = Number(ex.quantidade) + Number(a.p_quantidade || 1); ex.ultima_procura = hoje();
            if (a.p_cliente) ex.cliente = a.p_cliente; if (a.p_telefone) ex.telefone = a.p_telefone;
            if (a.p_observacao) ex.observacao = [ex.observacao, a.p_observacao].filter(Boolean).join(" | ");
            res = ex.id;
          } else res = inserirSem("procuradas", { descricao: d, aplicacao: a.p_aplicacao || null, quantidade: a.p_quantidade || 1, cliente: a.p_cliente || null, telefone: a.p_telefone || null, observacao: a.p_observacao || null }).id;
        }
        salvar();
        return res;
      } catch (e) { db = antes; throw e; }
    },
  };
})();

// ---------- Carga e gravação ----------
async function recarregar(silencioso) {
  try {
    const d = await B.carregar();
    const n = o => { for (const k of ["estoque", "estoque_minimo", "custo", "preco_venda", "quantidade", "custo_unit", "preco_unit", "saldo_antes", "saldo_depois", "total_pecas", "custo_pecas", "mao_de_obra", "desconto"]) if (k in o && o[k] != null) o[k] = Number(o[k]); return o; };
    S.pecas = d.pecas.map(n); S.clientes = d.clientes; S.vendas = d.vendas.map(n);
    S.movimentos = d.movimentos.map(n); S.procuradas = d.procuradas.map(n); S.pedidos = d.pedidos || [];
    pedidoDoBanco(); cotacaoDoBanco();
    S.carregado = true;
    aviso("");
  } catch (e) {
    if (!silencioso) aviso(e.message || "Não consegui carregar os dados.");
  }
}
// grava, recarrega e avisa se alguma peça acabou de chegar no estoque mínimo
async function gravarE(fn, okMsg) {
  const antes = new Set(S.pecas.filter(precisaRepor).map(p => p.id));
  try {
    const r = await fn();
    await recarregar();
    const novas = S.pecas.filter(p => precisaRepor(p) && !antes.has(p.id));
    desenharNav();
    if (novas.length) toast("Atenção: " + novas.map(p => p.nome).join(", ") + (novas.length > 1 ? " chegaram" : " chegou") + " no estoque mínimo — já está no relatório de reposição.", true, 7000);
    else if (okMsg) toast(typeof okMsg === "function" ? okMsg(r) : okMsg);
    return r == null ? true : r;   // função sem retorno (void) também é sucesso
  } catch (e) {
    toast(e.message || "Não foi possível gravar.", true, 6000);
    return false;
  }
}

// ---------- Avisos, janela ----------
function aviso(t) { const a = $("aviso"); a.hidden = !t; a.textContent = t || ""; }
let tToast;
function toast(t, alerta, ms) {
  const el = $("toast"); el.textContent = t; el.className = "toast" + (alerta ? " alerta" : ""); el.hidden = false;
  clearTimeout(tToast); tToast = setTimeout(() => { el.hidden = true; }, ms || 3200);
}
function abrirModal(titulo, html, aoAbrir) {
  $("modal-titulo").textContent = titulo; $("modal-corpo").innerHTML = html; $("modal").hidden = false;
  if (aoAbrir) aoAbrir($("modal-corpo"));
}
function fecharModal() { $("modal").hidden = true; $("modal-corpo").innerHTML = ""; }
// clicar fora da janela não fecha (só o X, Cancelar ou Esc)
$("modal").addEventListener("click", e => { if (e.target.closest("[data-fechar]")) fecharModal(); });
document.addEventListener("keydown", e => { if (e.key === "Escape" && !$("modal").hidden) fecharModal(); });
function confirmar(titulo, texto, botao, perigo) {
  return new Promise(res => {
    abrirModal(titulo, `<p style="margin:0 0 16px">${texto}</p><div class="acoes"><button class="btn" data-n type="button">Voltar</button><button class="btn ${perigo ? "danger" : "primary"}" data-s type="button">${esc(botao)}</button></div>`, c => {
      c.querySelector("[data-n]").onclick = () => { fecharModal(); res(false); };
      c.querySelector("[data-s]").onclick = () => { fecharModal(); res(true); };
    });
  });
}

// ---------- Navegação ----------
const NAV = [
  { label: "Operação", items: [
    { id: "painel", nome: "Painel", ic: "painel" },
    { id: "entrada", nome: "Entrada de peças", curto: "Entrada", ic: "entrada" },
    { id: "pedido", nome: "Pedido de compra", curto: "Pedido", ic: "pedido", badge: () => PED.itens.length, cor: "amber" },
    { id: "saida", nome: "Saída / venda", curto: "Saída", ic: "saida" },
    { id: "procuradas", nome: "Peças procuradas", curto: "Procuradas", ic: "procura", badge: () => S.procuradas.filter(p => p.status === "pendente").length, cor: "amber" },
  ] },
  { label: "Cadastros", items: [
    { id: "pecas", nome: "Estoque de peças", curto: "Estoque", ic: "caixa", badge: () => S.pecas.filter(precisaRepor).length },
    { id: "precos", nome: "Preços de venda", ic: "preco" },
    { id: "clientes", nome: "Clientes", ic: "cliente" },
    { id: "usuarios", nome: "Usuários", ic: "usuarios", admin: true },
  ] },
  { label: "Relatórios", items: [{ id: "relatorios", nome: "Relatórios", ic: "relatorio" }] },
];
const TODOS = NAV.flatMap(g => g.items);
function desenharNav() {
  const b = it => { const n = it.badge ? it.badge() : 0; return n ? `<b class="badge ${it.cor || ""}">${n}</b>` : ""; };
  const vis = it => !it.admin || S.papel === "admin";
  $("sb-nav").innerHTML = NAV.map(g => `<div class="sb-section"><div class="sb-section-label">${g.label}</div>${g.items.filter(vis).map(it =>
    `<a class="sb-item${UI.pagina === it.id ? " active" : ""}" href="#/${it.id}">${ic(it.ic)}<span>${it.nome}</span>${b(it)}</a>`).join("")}</div>`).join("");
  const baixo = ["painel", "entrada", "saida", "procuradas"].map(id => TODOS.find(x => x.id === id));
  const mais = ["pedido", "pecas", "precos", "clientes", "relatorios", "usuarios"].filter(id => vis(TODOS.find(x => x.id === id)));
  const noMais = mais.includes(UI.pagina);
  const nMais = S.pecas.filter(precisaRepor).length;
  $("bnav").innerHTML = baixo.map(it => `<a class="bn${UI.pagina === it.id ? " active" : ""}" href="#/${it.id}">${ic(it.ic, 22)}${b(it)}<span>${it.curto || it.nome}</span></a>`).join("")
    + `<button class="bn${noMais ? " active" : ""}" id="bn-mais" type="button">${ic("mais", 22)}${nMais ? `<b class="badge">${nMais}</b>` : ""}<span>Mais</span></button>`;
  $("bn-mais").onclick = () => abrirModal("Mais opções", `<div class="lista card">${mais.map(id => { const it = TODOS.find(x => x.id === id); return `<a class="li" href="#/${id}" data-fechar style="text-decoration:none;color:inherit"><span class="ico aju">${ic(it.ic)}</span><div class="li-main"><b>${it.nome}</b></div>${b(it)}</a>`; }).join("")}
    <button class="li tema-btn" data-acao="tema" type="button"><span class="ico aju">${ic("lua")}</span><div class="li-main"><b><span class="tema-escuro">Tela escura</span><span class="tema-claro">Tela clara</span></b></div></button>
    <button class="li" data-acao="sair" type="button"><span class="ico sai">${ic("sair")}</span><div class="li-main"><b>Sair</b><small>${esc(S.usuario)}</small></div></button></div>
    <div class="versao">Versão ${VERSAO_APP} <button class="btn sm ghost" data-acao="atualizar" type="button">${ic("atualizar", 14)} Procurar atualização</button></div>`);
  const atual = TODOS.find(x => x.id === UI.pagina);
  $("mtop-sub").textContent = atual ? atual.nome : "Estoque de peças";
}
function irPara(id) { if (location.hash !== "#/" + id) location.hash = "#/" + id; else render(); }
window.addEventListener("hashchange", () => { fecharModal(); render(); window.scrollTo(0, 0); });
document.addEventListener("click", e => {
  if (e.target.closest("[data-acao=sair]")) { fecharModal(); sair(); }
  else if (e.target.closest("[data-acao=tema]")) trocarTema();
  else if (e.target.closest("[data-acao=atualizar]")) procurarAtualizacao(e.target.closest("[data-acao=atualizar]"));
});
function trocarTema() {
  const t = document.documentElement.dataset.tema === "escuro" ? "claro" : "escuro";
  document.documentElement.dataset.tema = t;
  try { localStorage.setItem("jjmotos.tema", t); } catch {}
  const m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = t === "escuro" ? "#11151d" : "#ffffff";
}
// compara com a versão publicada; se houver nova, limpa a cópia guardada e recarrega
async function procurarAtualizacao(btn) {
  if (navigator.onLine === false) return toast("Sem internet para procurar atualização.", true);
  btn.disabled = true;
  try {
    const t = await (await fetch("app.js", { cache: "reload" })).text();
    const m = t.match(/const VERSAO_APP = (\d+);/);
    const nova = m ? Number(m[1]) : VERSAO_APP;
    if (nova <= VERSAO_APP) { toast("Você já está na versão mais nova (" + VERSAO_APP + ")."); return; }
    toast("Atualizando para a versão " + nova + "…");
    if ("serviceWorker" in navigator) { const reg = await navigator.serviceWorker.getRegistration(); if (reg) await reg.update().catch(() => {}); }
    await Promise.all(["./", "index.html", "estilo.css"].map(u => fetch(u, { cache: "reload" }).catch(() => {})));
    if (window.caches) await Promise.all((await caches.keys()).map(k => caches.delete(k)));
    setTimeout(() => location.reload(), 500);
  } catch { toast("Não consegui procurar atualização agora.", true); }
  finally { btn.disabled = false; }
}

function render() {
  const id = (location.hash.match(/^#\/([\w-]+)/) || [])[1];
  UI.pagina = PAGINAS[id] ? id : "painel";
  desenharNav();
  const el = $("pagina");
  if (!S.carregado) { el.innerHTML = '<div class="vazio">Carregando…</div>'; return; }
  PAGINAS[UI.pagina](el);
}
const cab = (titulo, sub, acoes) => `<div class="page-head"><div><h1>${titulo}</h1><p>${sub}</p></div>${acoes ? `<div class="head-acoes">${acoes}</div>` : ""}</div>`;

// liga campos [data-k] a um objeto de estado (o que foi digitado sobrevive às trocas de tela)
function ligar(raiz, obj) {
  raiz.querySelectorAll("[data-k]").forEach(inp => {
    const k = inp.dataset.k;
    if (obj[k] != null && inp.type !== "checkbox") inp.value = obj[k];
    inp.addEventListener("input", () => { obj[k] = inp.value; });
    inp.addEventListener("change", () => { obj[k] = inp.value; });
  });
}

// ---------- Busca com sugestões ----------
function ligarBusca(input, fonte, aoEscolher) {
  const caixa = document.createElement("div"); caixa.className = "sugestoes"; caixa.hidden = true;
  input.parentElement.appendChild(caixa);
  let ops = [], sel = -1;
  const mostrar = () => {
    ops = fonte(input.value);
    sel = ops.length ? 0 : -1;
    caixa.innerHTML = ops.map((o, i) => `<button type="button" class="sug${o.cls ? " " + o.cls : ""}${i === sel ? " on" : ""}" data-i="${i}">${o.html}</button>`).join("");
    caixa.hidden = !ops.length;
  };
  input.addEventListener("input", mostrar);
  input.addEventListener("click", mostrar);
  input.addEventListener("blur", () => setTimeout(() => { caixa.hidden = true; }, 180));
  input.addEventListener("keydown", e => {
    if (caixa.hidden) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); sel = (sel + (e.key === "ArrowDown" ? 1 : -1) + ops.length) % ops.length; caixa.querySelectorAll(".sug").forEach((b, i) => b.classList.toggle("on", i === sel)); }
    else if (e.key === "Enter" && sel >= 0) { e.preventDefault(); caixa.hidden = true; aoEscolher(ops[sel]); }
  });
  caixa.addEventListener("mousedown", e => e.preventDefault());
  caixa.addEventListener("click", e => { const b = e.target.closest(".sug"); if (b) { caixa.hidden = true; aoEscolher(ops[+b.dataset.i]); } });
}
function buscarPecas(texto, lim = 12) {
  const t = norm(texto);
  const lista = ativas().filter(p => !t || norm([p.nome, p.marca, p.aplicacao].join(" ")).includes(t));
  return lista.slice(0, lim);
}
const situacao = p => (Number(p.estoque) <= 0 ? '<span class="pill red">Zerada</span>' : precisaRepor(p) ? '<span class="pill amber">Repor</span>' : '<span class="pill green">OK</span>');
const sugPeca = p => ({ valor: p, html: `<span><b>${esc(p.nome)}</b><small>${esc([p.marca, p.aplicacao].filter(Boolean).join(" · ") || "—")}</small></span><span style="text-align:right"><b>${qt(p.estoque)} ${esc(p.unidade)}</b><small>${brl(p.preco_venda)}</small></span>` });

// campo de peça: escolhida (com botão trocar) ou busca
function campoPeca(id, pecaId, rotulo) {
  const p = pecaId && pecaPorId(pecaId);
  if (p) return `<div class="field"><span class="label">${rotulo}</span><div class="escolhida"><div><b>${esc(p.nome)}</b><small>${esc([p.marca, p.aplicacao].filter(Boolean).join(" · "))} · estoque ${qt(p.estoque)} ${esc(p.unidade)} ${situacao(p)}</small></div><button class="btn sm" type="button" id="${id}-trocar">Trocar</button></div></div>`;
  return `<div class="field"><label for="${id}">${rotulo}</label><input class="input maiusc" id="${id}" autocomplete="off" autocapitalize="characters" placeholder="Digite nome, marca ou moto"></div>`;
}

// marcas já usadas, para sugerir ao digitar
const listaMarcas = () => `<datalist id="dl-marca">${[...new Set(S.pecas.map(x => x.marca).filter(Boolean))].sort().map(m => `<option value="${esc(m)}">`).join("")}</datalist>`;

// ---------- Cadastro de peça ----------
function formPeca(p, preenche, aoSalvar, cotar) {
  const nova = !p;
  p = p || Object.assign({ nome: "", marca: "", aplicacao: "", unidade: "un", estoque_minimo: 1, preco_venda: "", custo: "" }, preenche || {});
  abrirModal(nova ? "Cadastrar peça" : "Editar peça", `<form class="form" id="f-peca">
    <div class="field"><label>Nome da peça *</label><input class="input maiusc" name="nome" required maxlength="120" autocapitalize="characters" value="${esc(p.nome)}" placeholder="ex.: Pastilha de freio dianteira"></div>
    <div class="row2"><div class="field"><label>Marca</label><input class="input maiusc" name="marca" list="dl-marca" autocapitalize="characters" value="${esc(p.marca)}" placeholder="ex.: Cobreq"></div>
      <div class="field"><label>Serve na moto</label><input class="input" name="aplicacao" value="${esc(p.aplicacao)}" placeholder="ex.: CG 160, Fan"></div></div>
    ${cotar ? `<div class="field"><label>Quantidade para cotar *</label><input class="input" name="cotar" required inputmode="decimal" value="1"></div>` : ""}
    <div class="row2"><div class="field"><label>Unidade</label><select class="input" name="unidade">${UNIDADES.map(u => `<option${u === p.unidade ? " selected" : ""}>${u}</option>`).join("")}</select></div>
      <div class="field"><label>Estoque mínimo</label><input class="input" name="estoque_minimo" inputmode="decimal" value="${esc(qt(p.estoque_minimo))}"></div></div>
    ${listaMarcas()}
    <div class="row2"><div class="field"><label>${nova ? "Custo (compra)" : "Custo médio"}</label><input class="input" name="custo" inputmode="decimal" value="${p.custo === "" ? "" : esc(String(p.custo).replace(".", ","))}" placeholder="0,00"></div>
      <div class="field"><label>Preço de venda</label><input class="input" name="preco_venda" inputmode="decimal" value="${p.preco_venda === "" ? "" : esc(String(p.preco_venda).replace(".", ","))}" placeholder="0,00"></div></div>
    ${nova ? `<div class="field"><label>${cotar ? "Quantidade que já tem no estoque" : "Quantidade que já tem agora"}</label><input class="input" name="inicial" inputmode="decimal" placeholder="0"><span class="hint">Entra no estoque como primeira entrada.</span></div>`
      : `<p class="hint" style="margin:0">O estoque (${qt(p.estoque)} ${esc(p.unidade)}) muda só por entrada, saída ou ajuste. O custo médio se atualiza sozinho a cada entrada.</p>`}
    <div class="acoes"><button class="btn" type="button" data-fechar>Cancelar</button><button class="btn primary" type="submit">Salvar peça</button></div></form>`, c => {
    const f = c.querySelector("#f-peca"); f.nome.focus();
    f.onsubmit = async e => {
      e.preventDefault();
      const nome = f.nome.value.trim().toUpperCase(); if (!nome) return;   // nome da peça sempre em maiúscula
      const marca = f.marca.value.trim().toUpperCase() || null;
      const dup = ativas().find(x => x.id !== p.id && norm(x.nome) === norm(nome) && norm(x.marca) === norm(marca) && norm(x.aplicacao) === norm(f.aplicacao.value));
      if (dup && !(await confirmar("Peça parecida", `Já existe <b>${esc(dup.nome)}</b> cadastrada. Cadastrar outra assim mesmo?`, "Cadastrar")) ) return;
      const dados = { nome, marca, aplicacao: f.aplicacao.value.trim() || null,
        unidade: f.unidade.value, estoque_minimo: num(f.estoque_minimo.value), preco_venda: num(f.preco_venda.value), custo: num(f.custo.value) };
      const ini = nova ? num(f.inicial.value) : 0, qCotar = cotar ? f.cotar.value.trim() : "";
      if (cotar && !(num(qCotar) > 0)) return toast("Informe a quantidade para cotar.", true);
      f.querySelector("[type=submit]").disabled = true;
      const r = await gravarE(async () => {
        const row = nova ? await B.inserir("pecas", dados) : await B.atualizar("pecas", p.id, Object.assign(dados, { atualizado_em: new Date().toISOString() }));
        if (ini > 0) await B.inserir("movimentos", { peca_id: row.id, peca_nome: row.nome, tipo: "entrada", quantidade: ini, custo_unit: dados.custo, observacao: "Estoque inicial" });
        return row;
      }, nova ? "Peça cadastrada." : "Peça atualizada.");
      if (r) { fecharModal(); if (aoSalvar) aoSalvar(r, qCotar); else render(); }
      else f.querySelector("[type=submit]").disabled = false;
    };
  });
}

function ajustarEstoque(p) {
  abrirModal("Ajustar estoque", `<form class="form" id="f-aj"><p style="margin:0"><b>${esc(p.nome)}</b><br><span class="muted">O sistema diz que tem ${qt(p.estoque)} ${esc(p.unidade)}. Informe quanto tem de verdade na prateleira.</span></p>
    <div class="field"><label>Quantidade contada</label><input class="input grande" name="q" inputmode="decimal" required></div>
    <div class="field"><label>Motivo</label><input class="input" name="obs" placeholder="ex.: contagem, avaria, perda"></div>
    <div class="acoes"><button class="btn" type="button" data-fechar>Cancelar</button><button class="btn primary">Salvar contagem</button></div></form>`, c => {
    const f = c.querySelector("#f-aj"); f.q.focus();
    f.onsubmit = async e => {
      e.preventDefault();
      const q = num(f.q.value); if (q < 0) return toast("Quantidade inválida", true);
      const ok = await gravarE(() => B.inserir("movimentos", { peca_id: p.id, peca_nome: p.nome, tipo: "ajuste", quantidade: q, observacao: f.obs.value.trim() || "Ajuste de contagem" }), "Estoque ajustado.");
      if (ok) { fecharModal(); render(); }
    };
  });
}

const tipoMov = { entrada: ["ent", "+", "Entrada"], saida: ["sai", "−", "Saída"], ajuste: ["aju", "=", "Ajuste"] };
function liMov(m, comPeca = true) {
  const [cls, sinal, nome] = tipoMov[m.tipo];
  const quem = m.tipo === "saida" ? m.cliente_nome : m.tipo === "entrada" ? m.fornecedor : m.observacao;
  const valor = m.tipo === "saida" ? brl(m.quantidade * m.preco_unit) : m.tipo === "entrada" ? brl(m.quantidade * m.custo_unit) : "";
  return `<div class="li"><span class="ico ${cls}">${sinal}</span><div class="li-main"><b>${comPeca ? esc(m.peca_nome) : nome}</b><small>${nome}${quem ? " · " + esc(quem) : ""} · ${fmtData(m.data)}</small></div>
    <div class="li-side"><b>${sinal}${qt(m.quantidade)}</b><small>${valor || "saldo " + qt(m.saldo_depois)}</small></div></div>`;
}

function detalhePeca(p) {
  const movs = S.movimentos.filter(m => m.peca_id === p.id).slice(0, 40);
  const vendidos = S.movimentos.filter(m => m.peca_id === p.id && m.tipo === "saida").reduce((s, m) => s + m.quantidade, 0);
  abrirModal(p.nome, `<div class="kpis" style="grid-template-columns:repeat(3,1fr)">
      <div class="card kpi"><span>Estoque</span><strong>${qt(p.estoque)}</strong><small>${situacao(p)} mín. ${qt(p.estoque_minimo)}</small></div>
      <div class="card kpi"><span>Custo médio</span><strong>${brl(p.custo)}</strong><small>venda ${brl(p.preco_venda)}</small></div>
      <div class="card kpi"><span>Vendidas</span><strong>${qt(vendidos)}</strong><small>${esc(p.unidade)}</small></div></div>
    <p class="muted" style="margin:0 0 12px">${esc([p.marca && "Marca " + p.marca, p.aplicacao && "Moto: " + p.aplicacao].filter(Boolean).join(" · "))}</p>
    <div class="acoes" style="margin-bottom:14px"><button class="btn primary" data-a="ent" type="button">${ic("entrada", 17)} Dar entrada</button><button class="btn" data-a="aj" type="button">Ajustar estoque</button><button class="btn" data-a="ed" type="button">Editar</button></div>
    <div class="card"><div class="card-head"><h2>Movimentações</h2><small>${movs.length ? "últimas " + movs.length : ""}</small></div><div class="lista">${movs.map(m => liMov(m, false)).join("") || '<div class="vazio">Nenhuma movimentação ainda.</div>'}</div></div>
    <div class="acoes" style="margin-top:14px"><button class="btn danger" data-a="del" type="button">${p.ativo === false ? "Reativar peça" : "Desativar peça"}</button></div>`, c => {
    c.querySelector("[data-a=ent]").onclick = () => { UI.entrada.peca_id = p.id; UI.entrada.custo_unit = p.custo ? String(p.custo).replace(".", ",") : ""; fecharModal(); irPara("entrada"); };
    c.querySelector("[data-a=aj]").onclick = () => ajustarEstoque(p);
    c.querySelector("[data-a=ed]").onclick = () => formPeca(p);
    c.querySelector("[data-a=del]").onclick = async () => {
      if (p.ativo === false) { if (await gravarE(() => B.atualizar("pecas", p.id, { ativo: true }), "Peça reativada.")) { fecharModal(); render(); } return; }
      if (!(await confirmar("Desativar peça", `<b>${esc(p.nome)}</b> sai das buscas e dos relatórios. O histórico continua guardado e dá para reativar depois.`, "Desativar", true))) return;
      if (await gravarE(() => B.atualizar("pecas", p.id, { ativo: false }), "Peça desativada.")) render();
    };
  });
}

// ---------- Páginas ----------
const PAGINAS = {};

PAGINAS.painel = el => {
  const at = ativas();
  const mes = UI.mesPainel || hoje().slice(0, 7);
  const mesAtual = mes === hoje().slice(0, 7);
  const vm = vendasValidas().filter(v => v.data.slice(0, 7) === mes);
  const vh = vendasValidas().filter(v => v.data === hoje());
  const repor = at.filter(precisaRepor).sort((a, b) => a.estoque / (a.estoque_minimo || 1) - b.estoque / (b.estoque_minimo || 1));
  const zer = at.filter(zerada);
  const proc = S.procuradas.filter(p => p.status === "pendente").sort((a, b) => b.vezes - a.vezes);
  const valorEst = at.reduce((s, p) => s + Math.max(p.estoque, 0) * p.custo, 0);
  const itensEst = at.reduce((s, p) => s + Math.max(p.estoque, 0), 0);
  const fat = vm.reduce((s, v) => s + totalVenda(v), 0), luc = vm.reduce((s, v) => s + lucroVenda(v), 0);
  const lucroEst = at.reduce((s, p) => s + Math.max(p.estoque, 0) * (p.preco_venda - p.custo), 0);
  const dm = new Date(mes + "-02T12:00");
  const nomeMes = dm.toLocaleString("pt-BR", { month: "long" }) + (dm.getFullYear() !== new Date().getFullYear() ? " de " + dm.getFullYear() : "");
  el.innerHTML = cab("Painel", "Acompanhamento do estoque, vendas e faltas da oficina.",
    `<label class="mes-sel"><span>Mês</span><input class="input" type="month" id="pn-mes" value="${mes}" max="${hoje().slice(0, 7)}"></label><a class="btn esconde-cel" href="#/entrada">${ic("entrada", 17)} Entrada</a><a class="btn primary esconde-cel" href="#/saida">${ic("saida", 17)} Saída / venda</a>`) + `
    <div class="kpis">
      <button class="card kpi" data-ir="pecas" type="button"><span>Peças em estoque</span><strong>${qt(itensEst)}</strong><small>${at.length} itens cadastrados</small></button>
      <button class="card kpi" data-rel="estoque" type="button"><span>Valor do estoque</span><strong>${brl(valorEst)}</strong><small>pelo custo de compra</small></button>
      <button class="card kpi ok" data-rel="estoque" type="button"><span>Lucro do estoque</span><strong>${brl(lucroEst)}</strong><small>se vender tudo pelo preço de venda</small></button>
      <button class="card kpi ${repor.length ? "alerta" : "ok"}" data-rel="reposicao" type="button"><span>Precisa repor</span><strong>${repor.length}</strong><small>no estoque mínimo ou abaixo</small></button>
      <button class="card kpi ${zer.length ? "alerta" : "ok"}" data-rel="faltas" type="button"><span>Zeradas (faltas)</span><strong>${zer.length}</strong><small>sem nenhuma unidade</small></button>
      <button class="card kpi" data-mesrel="1" type="button"><span>Vendas de ${nomeMes}</span><strong>${brl(fat)}</strong><small>${vm.length} venda(s)${mesAtual ? " · hoje " + brl(vh.reduce((s, v) => s + totalVenda(v), 0)) : ""}</small></button>
      <button class="card kpi ok" data-mesrel="1" type="button"><span>Lucro de ${nomeMes}</span><strong>${brl(luc)}</strong><small>margem ${pct(fat ? luc / fat : NaN)}</small></button>
      <button class="card kpi ${proc.length ? "aten" : ""}" data-ir="procuradas" type="button"><span>Procuradas pendentes</span><strong>${proc.length}</strong><small>peças para comprar</small></button>
    </div>
    <div class="grid g2">
      <div class="card"><div class="card-head"><h2>Precisa repor</h2><button class="btn sm" data-rel="reposicao" type="button">Relatório</button></div>
        <div class="lista">${repor.slice(0, 8).map(p => `<button class="li" data-peca="${p.id}" type="button"><span class="ico ${p.estoque <= 0 ? "sai" : "pro"}">!</span><div class="li-main"><b>${esc(p.nome)}</b><small>${esc(p.aplicacao ? p.aplicacao + " · " : "")}mínimo ${qt(p.estoque_minimo)}</small></div><div class="li-side"><b>${qt(p.estoque)} ${esc(p.unidade)}</b><small>comprar ${qt(sugestao(p))}</small></div></button>`).join("") || '<div class="vazio">Tudo acima do estoque mínimo.</div>'}</div></div>
      <div class="card"><div class="card-head"><h2>Mais procuradas (não temos)</h2><button class="btn sm" data-rel="procuradas" type="button">Relatório</button></div>
        <div class="lista">${proc.slice(0, 8).map(p => `<div class="li"><span class="ico pro">?</span><div class="li-main"><b>${esc(p.descricao)}</b><small>${esc([p.aplicacao, p.cliente].filter(Boolean).join(" · ") || "—")} · ${fmtData(p.ultima_procura)}</small></div><div class="li-side"><b>${p.vezes}×</b><small>${qt(p.quantidade)} un</small></div></div>`).join("") || '<div class="vazio">Nenhuma peça procurada pendente.</div>'}</div></div>
      <div class="card"><div class="card-head"><h2>Últimas movimentações</h2><button class="btn sm" data-rel="movimentacoes" type="button">Relatório</button></div>
        <div class="lista">${S.movimentos.slice(0, 10).map(m => liMov(m)).join("") || '<div class="vazio">Nada lançado ainda. Comece pela entrada de peças.</div>'}</div></div>
      <div class="card"><div class="card-head"><h2>Últimas vendas</h2><button class="btn sm" data-rel="clientes" type="button">Relatório</button></div>
        <div class="lista">${vendasValidas().slice(0, 10).map(liVenda).join("") || '<div class="vazio">Nenhuma venda ainda.</div>'}</div></div>
    </div>`;
  ligarPainelBotoes(el);
  el.querySelector("#pn-mes").onchange = e => { UI.mesPainel = e.target.value || hoje().slice(0, 7); render(); };
  el.querySelectorAll("[data-mesrel]").forEach(b => b.onclick = () => {
    const [y, m] = mes.split("-").map(Number);
    Object.assign(UI.rel, { tipo: "lucro", periodo: "livre", de: mes + "-01", ate: isoLocal(new Date(y, m, 0)) });
    irPara("relatorios");
  });
};
function ligarPainelBotoes(el) {
  el.querySelectorAll("[data-ir]").forEach(b => b.onclick = () => { if (b.dataset.ir === "pecas") UI.pecasFiltro = "todas"; irPara(b.dataset.ir); });
  el.querySelectorAll("[data-rel]").forEach(b => b.onclick = () => { UI.rel.tipo = b.dataset.rel; irPara("relatorios"); });
  el.querySelectorAll("[data-peca]").forEach(b => b.onclick = () => detalhePeca(pecaPorId(b.dataset.peca)));
  el.querySelectorAll("[data-venda]").forEach(b => b.onclick = () => detalheVenda(S.vendas.find(v => v.id === b.dataset.venda)));
}
const liVenda = v => `<button class="li" data-venda="${v.id}" type="button"><span class="ico sai">${ic("cliente", 17)}</span><div class="li-main"><b>${esc(v.cliente_nome)}</b><small>nº ${v.numero} · ${fmtData(v.data)} · ${esc((v.itens || []).map(i => qt(i.quantidade) + "× " + i.peca_nome).join(", ") || "—")}</small></div><div class="li-side"><b>${brl(totalVenda(v))}</b><small>${v.cancelada ? '<span class="pill gray">Cancelada</span>' : esc(v.forma_pagamento)}</small></div></button>`;

// --- Entrada ---
PAGINAS.entrada = el => {
  const E = UI.entrada;
  const p = E.peca_id && pecaPorId(E.peca_id);
  if (p && E.precoDe !== p.id) { E.preco_venda = vNum(p.preco_venda); E.marca = p.marca || ""; E.precoDe = p.id; }   // traz o preço e a marca atuais da peça
  if (!p) E.precoDe = null;
  const forn = [...new Set(S.movimentos.filter(m => m.fornecedor).map(m => m.fornecedor))];
  const recentes = S.movimentos.filter(m => m.tipo === "entrada").slice(0, 15);
  el.innerHTML = cab("Entrada de peças", "Peça que chegou do fornecedor soma no estoque.", `<button class="btn" id="e-nova" type="button">${ic("mais2", 17)} Cadastrar peça</button>`) + `
  <div class="form-cols">
    <div class="card card-pad"><form class="form" id="f-ent">
      ${campoPeca("e-peca", E.peca_id, "Peça *")}
      <div class="row2"><div class="field"><label>Quantidade *</label><input class="input grande" data-k="quantidade" inputmode="decimal" placeholder="0" required></div>
        <div class="field"><label>Custo unitário (R$)</label><input class="input grande" data-k="custo_unit" inputmode="decimal" placeholder="${p ? esc(vNum(p.custo) || "0,00") : "0,00"}"></div></div>
      <div class="row2"><div class="field"><label>Preço de venda (R$)</label><input class="input grande" data-k="preco_venda" inputmode="decimal" placeholder="0,00"></div>
        <div class="field"><label>Marca</label><input class="input grande maiusc" data-k="marca" list="dl-marca" autocapitalize="characters" placeholder="ex.: Cobreq"></div></div>
      <span class="hint" id="e-margem" style="margin-top:-6px"></span>${listaMarcas()}
      <div class="row2"><div class="field"><label>Fornecedor</label><input class="input" data-k="fornecedor" list="dl-forn" placeholder="de quem comprou"></div>
        <div class="field"><label>Data</label><input class="input" type="date" data-k="data"></div></div>
      <datalist id="dl-forn">${forn.map(f => `<option value="${esc(f)}">`).join("")}</datalist>
      <div class="field"><label>Observação</label><input class="input" data-k="observacao" placeholder="nº da nota, etc."></div>
      <p class="hint" id="e-prev" style="margin:0"></p>
      <button class="btn primary block" type="submit">${ic("entrada", 18)} Dar entrada</button>
    </form></div>
    <div class="card"><div class="card-head"><h2>Entradas recentes</h2><small>toque para desfazer</small></div><div class="lista">${recentes.map(m => `<button class="li" data-mov="${m.id}" type="button"><span class="ico ent">+</span><div class="li-main"><b>${esc(m.peca_nome)}</b><small>${esc(m.fornecedor || "sem fornecedor")} · ${fmtData(m.data)}</small></div><div class="li-side"><b>+${qt(m.quantidade)}</b><small>${brl(m.custo_unit)} un</small></div></button>`).join("") || '<div class="vazio">Nenhuma entrada ainda.</div>'}</div></div>
  </div>`;
  const f = el.querySelector("#f-ent"); ligar(f, E);
  const prev = () => { const pp = E.peca_id && pecaPorId(E.peca_id); const q = num(E.quantidade); el.querySelector("#e-prev").textContent = pp && q > 0 ? `Estoque vai de ${qt(pp.estoque)} para ${qt(pp.estoque + q)} ${pp.unidade}.` : ""; };
  const margem = () => {
    const pp = E.peca_id && pecaPorId(E.peca_id); const h = el.querySelector("#e-margem");
    const c = num(E.custo_unit) || (pp ? pp.custo : 0), v = num(E.preco_venda);
    h.textContent = v > 0 && c > 0 ? `Lucro de ${brl(v - c)} por ${pp ? pp.unidade : "un"} (${pct(sobreCusto(v, c))} sobre o custo).` : v > 0 ? "" : "Sem preço de venda: a peça sai na venda por R$ 0,00 até definir.";
  };
  f.addEventListener("input", () => { prev(); margem(); }); prev(); margem();
  const escolher = pp => { E.peca_id = pp.id; if (!E.custo_unit && pp.custo) E.custo_unit = String(pp.custo).replace(".", ","); render(); (() => { const q = el.querySelector("[data-k=quantidade]"); q && q.focus(); })(); };
  if (!p) {
    const inp = el.querySelector("#e-peca");
    ligarBusca(inp, t => {
      const r = buscarPecas(t).map(sugPeca);
      if (t.trim()) r.push({ cls: "novo", novo: t.trim().toUpperCase(), html: `<span>+ Cadastrar “${esc(t.trim().toUpperCase())}” como peça nova</span>` });
      return r;
    }, o => (o.novo ? formPeca(null, { nome: o.novo }, escolher) : escolher(o.valor)));
  } else el.querySelector("#e-peca-trocar").onclick = () => { E.peca_id = null; E.custo_unit = ""; render(); el.querySelector("#e-peca").focus(); };
  el.querySelector("#e-nova").onclick = () => formPeca(null, null, escolher);
  f.onsubmit = async e => {
    e.preventDefault();
    const pp = E.peca_id && pecaPorId(E.peca_id);
    if (!pp) return toast("Escolha a peça.", true);
    const q = num(E.quantidade); if (q <= 0) return toast("Informe a quantidade.", true);
    f.querySelector("[type=submit]").disabled = true;
    const pv = num(E.preco_venda);
    const ok = await gravarE(async () => {
      await B.inserir("movimentos", { peca_id: pp.id, peca_nome: pp.nome, tipo: "entrada", quantidade: q, custo_unit: num(E.custo_unit),
        fornecedor: E.fornecedor.trim() || null, observacao: E.observacao.trim() || null, data: E.data || hoje() });
      const muda = {}, mc = String(E.marca || "").trim().toUpperCase();
      if (pv > 0 && r2(pv) !== r2(pp.preco_venda)) muda.preco_venda = r2(pv);
      if (mc && mc !== (pp.marca || "")) muda.marca = mc;
      if (Object.keys(muda).length) await B.atualizar("pecas", pp.id, Object.assign(muda, { atualizado_em: new Date().toISOString() }));
    },
      () => `Entrada: ${qt(q)} × ${pp.nome}. Estoque agora: ${qt((pecaPorId(pp.id) || pp).estoque)}.`);
    if (ok) {
      // baixa da procurada, se a peça estava na lista
      const proc = S.procuradas.find(x => x.status === "pendente" && (x.peca_id === pp.id || norm(x.descricao) === norm(pp.nome)));
      if (proc) await gravarE(() => B.atualizar("procuradas", proc.id, { status: "comprada", peca_id: pp.id }), "Peça procurada marcada como comprada.");
      Object.assign(E, { peca_id: null, quantidade: "", custo_unit: "", preco_venda: "", marca: "", precoDe: null, observacao: "" });  // fornecedor e data ficam para a próxima peça da mesma nota
      render(); (() => { const i = $("e-peca"); i && i.focus(); })();
    } else f.querySelector("[type=submit]").disabled = false;
  };
  el.querySelectorAll("[data-mov]").forEach(b => b.onclick = async () => {
    const m = S.movimentos.find(x => x.id === b.dataset.mov);
    if (!(await confirmar("Desfazer entrada", `Tirar <b>${qt(m.quantidade)} × ${esc(m.peca_nome)}</b> do estoque (lançada em ${fmtData(m.data)})?`, "Desfazer entrada", true))) return;
    if (await gravarE(() => B.excluir("movimentos", m.id), "Entrada desfeita.")) render();
  });
};

// --- Pedido de compra ---
const CHAVE_PEDIDO = "jjmotos.pedido.v1";
// O pedido aberto fica na tabela pedidos (aparece no celular e no computador).
// Sem a tabela (SQL ainda não rodado), fica guardado só no aparelho, como antes.
const pedidoVazio = () => ({ id: null, fornecedor: "", observacao: "", itens: [] });
let PED = pedidoVazio();
let pedidoNoBanco = true, timerPedido = null, pedidoPendente = 0, filaPedido = Promise.resolve();
const pedidoTemAlgo = () => PED.itens.length || PED.fornecedor.trim() || PED.observacao.trim();
function pedidoDoBanco() {
  if (!pedidoNoBanco) { PED = Object.assign(pedidoVazio(), ler(CHAVE_PEDIDO) || {}, { id: null }); return; }
  if (timerPedido || pedidoPendente) return;      // ainda tem alteração indo para o banco
  const a = S.pedidos.filter(p => p.status === "aberto").sort((x, y) => String(y.atualizado_em).localeCompare(String(x.atualizado_em)))[0];
  const local = ler(CHAVE_PEDIDO);
  if (!a && local && (local.itens || []).length) {   // pedido montado antes só neste aparelho: sobe para o banco
    PED = Object.assign(pedidoVazio(), local, { id: null }); gravar(CHAVE_PEDIDO, null); salvarPedido(true); return;
  }
  PED = a ? { id: a.id, fornecedor: a.fornecedor || "", observacao: a.observacao || "", itens: Array.isArray(a.itens) ? a.itens : [] } : pedidoVazio();
}
function salvarPedido(jaJa) {
  if (!pedidoNoBanco) { gravar(CHAVE_PEDIDO, pedidoTemAlgo() ? PED : null); return Promise.resolve(); }
  clearTimeout(timerPedido);
  return new Promise(ok => { timerPedido = setTimeout(() => { timerPedido = null; enviarPedido().then(ok); }, jaJa ? 0 : 700); });
}
function enviarPedido() {
  pedidoPendente++;
  filaPedido = filaPedido.then(async () => {
    const agora = new Date().toISOString();
    const dados = { fornecedor: PED.fornecedor.trim() || null, observacao: PED.observacao.trim() || null, itens: PED.itens, atualizado_em: agora };
    if (!pedidoTemAlgo()) { if (PED.id) { await B.excluir("pedidos", PED.id); PED.id = null; } }
    else if (PED.id) await B.atualizar("pedidos", PED.id, dados);
    else PED.id = (await B.inserir("pedidos", Object.assign({ status: "aberto" }, dados))).id;
  }).catch(e => toast("O pedido não foi guardado no banco: " + (e.message || e), true, 6000))
    .finally(() => { pedidoPendente--; });
  return filaPedido;
}
const detalheItem = i => [marcaItem(i), motoItem(i)].filter(Boolean).join(" · ");
const marcaItem = i => i.marca ?? (((i.peca_id && pecaPorId(i.peca_id)) || {}).marca || "");   // a marca escrita no pedido vale mais que a do cadastro
const motoItem = i => { const p = i.peca_id && pecaPorId(i.peca_id); return p ? p.aplicacao || "" : (i.detalhe || ""); };
const nomeItem = i => { const p = i.peca_id && pecaPorId(i.peca_id); return p ? p.nome : i.nome; };
const semPreco = () => { const n = PED.itens.filter(i => !(num(i.custo) > 0)).length; return n ? `${n} peça(s) sem preço` : ""; };
const totalPedido = () => r2(PED.itens.reduce((s, i) => s + num(i.quantidade) * num(i.custo), 0));
function addPedido(item) {
  const ja = PED.itens.find(x => mesmoItem(item, x));
  if (ja) { ja.quantidade = vNum(num(ja.quantidade) + num(item.quantidade)) || "1"; return false; }
  PED.itens.push(item); return true;
}
function textoPedido() {
  const l = PED.itens.map(i => { const d = detalheItem(i); return `${qt(num(i.quantidade))} × ${nomeItem(i)}${d ? " (" + d + ")" : ""}`; });
  return `*Pedido de compra - JJ Motos*${PED.fornecedor ? "\nFornecedor: " + PED.fornecedor : ""}\nData: ${fmtData(hoje())}\n\n${l.join("\n")}${PED.observacao ? "\n\nObs.: " + PED.observacao : ""}`;
}
// --- Cotação de preços: peças e quantidades, sem preço; depois vira pedido ---
// Fica na tabela pedidos com status "cotacao". Se o banco ainda não aceita esse status
// (falta supabase/07-cotacao.sql), fica guardada só no aparelho e sobe quando o SQL for rodado.
const CHAVE_COT = "jjmotos.cotacao.v1";
const cotVazia = () => ({ id: null, observacao: "", itens: [] });
let COT = cotVazia();
let cotNoBanco = true, timerCot = null, cotPendente = 0, filaCot = Promise.resolve();
const cotTemAlgo = () => COT.itens.length || COT.observacao.trim();
// peça sem cadastro: mesmo nome e mesma moto (moto em branco combina com qualquer uma)
const mesmaMoto = (a, b) => !norm(a.detalhe) || !norm(b.detalhe) || norm(a.detalhe) === norm(b.detalhe);
const mesmoItem = (a, b) => (a.peca_id ? b.peca_id === a.peca_id : !b.peca_id && norm(b.nome) === norm(a.nome) && mesmaMoto(a, b));
function cotacaoDoBanco() {
  if (timerCot || cotPendente) return;             // ainda tem alteração indo para o banco
  const a = S.pedidos.filter(p => p.status === "cotacao").sort((x, y) => String(y.atualizado_em).localeCompare(String(x.atualizado_em)))[0];
  const local = ler(CHAVE_COT);
  COT = a ? { id: a.id, observacao: a.observacao || "", itens: Array.isArray(a.itens) ? a.itens : [] } : cotVazia();
  if (!local) return;
  for (const i of local.itens || []) if (!COT.itens.some(x => mesmoItem(i, x))) COT.itens.push(i);   // o que ficou só neste aparelho
  if (!COT.observacao) COT.observacao = local.observacao || "";
  if (pedidoNoBanco) salvarCotacao(true, true);
}
function salvarCotacao(jaJa, tentar) {
  if (!pedidoNoBanco || (!cotNoBanco && !tentar)) { gravar(CHAVE_COT, cotTemAlgo() ? COT : null); return; }
  clearTimeout(timerCot);
  timerCot = setTimeout(() => { timerCot = null; enviarCotacao(); }, jaJa ? 0 : 700);
}
function enviarCotacao() {
  cotPendente++;
  const antes = cotNoBanco;
  filaCot = filaCot.then(async () => {
    const dados = { observacao: COT.observacao.trim() || null, itens: COT.itens, atualizado_em: new Date().toISOString() };
    if (!cotTemAlgo()) { if (COT.id) { await B.excluir("pedidos", COT.id); COT.id = null; } }
    else if (COT.id) await B.atualizar("pedidos", COT.id, dados);
    else COT.id = (await B.inserir("pedidos", Object.assign({ status: "cotacao" }, dados))).id;
    gravar(CHAVE_COT, null); cotNoBanco = true;
  }).catch(e => {
    if (/pedidos_status_check|check constraint/i.test(e.message || "")) { cotNoBanco = false; gravar(CHAVE_COT, cotTemAlgo() ? COT : null); }
    else toast("A cotação não foi guardada no banco: " + (e.message || e), true, 6000);
  }).finally(() => {
    cotPendente--;
    if (antes !== cotNoBanco && UI.pagina === "pedido" && UI.pedidoAba === "cotacao" && !digitando() && $("modal").hidden) render();
  });
}
const itensCotados = () => COT.itens.filter(i => num(i.quantidade) > 0);
function textoCotacao() {
  const l = itensCotados().map(i => { const d = motoItem(i); return `${qt(num(i.quantidade))} × ${nomeItem(i)}${d ? " (" + d + ")" : ""}`; });
  return `*Cotação de preços - JJ Motos*\nData: ${fmtData(hoje())}\n\nFavor informar o preço de:\n${l.join("\n")}${COT.observacao ? "\n\nObs.: " + COT.observacao : ""}`;
}
const abasPedido = () => `<div class="chips" style="margin-bottom:12px">${[["cotacao", "Cotação", COT.itens.length], ["pedido", "Pedido", PED.itens.length]].map(([k, nn, q]) => `<button class="chip" data-aba="${k}" aria-pressed="${UI.pedidoAba === k}" type="button">${nn}${q ? ` (${q})` : ""}</button>`).join("")}</div>`;
const ligarAbasPedido = el => el.querySelectorAll("[data-aba]").forEach(b => b.onclick = () => { UI.pedidoAba = b.dataset.aba; render(); });
function telaCotacao(el) {
  const repor = S.pecas.filter(precisaRepor);
  el.innerHTML = cab("Cotação de preços", "Escolha as peças e as quantidades e mande para o fornecedor, sem preço. Com os preços na mão, transforme em pedido.",
    `<button class="btn" id="ct-xls" type="button">${ic("excel", 17)} Baixar Excel</button><button class="btn" id="ct-pdf" type="button">${ic("pdf", 17)} Baixar PDF</button><button class="btn" id="ct-zap" type="button">${ic("zap", 17)} WhatsApp</button>`) + abasPedido() + `
  <div class="form-cols">
    <div class="card"><div class="card-pad"><div class="form">
        <div class="field"><label for="ct-busca">Escolha as peças</label><input class="input maiusc" id="ct-busca" autocomplete="off" autocapitalize="characters" placeholder="Digite nome ou moto" value="${esc(UI.cotBusca)}"></div>
        <button class="btn" id="ct-nova" type="button">${ic("mais2", 17)} Cadastrar peça nova</button>
        <button class="btn" id="ct-repor" type="button" ${repor.length ? "" : "disabled"}>${ic("caixa", 17)} Marcar peças para repor (${repor.length})</button>
      </div></div>
      <div class="lista ct-lista" id="ct-pecas"></div></div>
    <div class="card carrinho"><div class="card-head"><h2>Itens da cotação</h2><small id="ct-n"></small></div>
      ${cotNoBanco && pedidoNoBanco ? "" : `<div class="erro" style="margin:10px 14px">Esta cotação está guardada só neste aparelho: falta rodar no Supabase o arquivo supabase/${pedidoNoBanco ? "07-cotacao" : "06-pedidos"}.sql.</div>`}
      <div class="lista" id="ct-itens"></div>
      <div class="card-pad" style="border-top:1px solid var(--border)"><div class="field" style="margin-bottom:12px"><label for="ct-obs">Observação</label><input class="input" id="ct-obs" placeholder="prazo de entrega, forma de pagamento…" value="${esc(COT.observacao)}"></div>
        <button class="btn primary block" id="ct-pedido" type="button">${ic("pedido", 18)} Montar pedido com esta cotação</button>
        <button class="btn block" id="ct-ler" type="button" style="margin-top:8px">${ic("excel", 17)} Ler Excel com os preços</button><input type="file" id="ct-arq" accept=".xlsx" hidden>
        <button class="btn ghost block" id="ct-limpar" type="button" style="margin-top:8px">${ic("lixo", 17)} Limpar cotação</button></div>
    </div>
  </div>`;
  ligarAbasPedido(el);
  const lista = el.querySelector("#ct-pecas"), caixa = el.querySelector("#ct-itens");
  const daPeca = id => COT.itens.find(i => i.peca_id === id);
  const contagem = () => {
    const n = itensCotados().length;
    el.querySelector("#ct-n").textContent = `${n} item(ns)`;
    el.querySelector('[data-aba="cotacao"]').textContent = "Cotação" + (COT.itens.length ? ` (${COT.itens.length})` : "");
    for (const id of ["ct-xls", "ct-pdf", "ct-zap", "ct-pedido"]) el.querySelector("#" + id).disabled = !n;
    el.querySelector("#ct-limpar").disabled = !cotTemAlgo();
  };
  const desenharItens = () => {
    caixa.innerHTML = COT.itens.map((i, k) => `<div class="li"><div class="li-main"><b>${esc(nomeItem(i))}</b>${i.peca_id ? `<small>${esc(motoItem(i) || "—")}</small>` : `<small>não cadastrada</small><input class="input maiusc ct-moto" data-im="${k}" autocapitalize="characters" autocomplete="off" maxlength="120" value="${esc(i.detalhe || "")}" placeholder="Modelo da moto" aria-label="Modelo da moto de ${esc(i.nome)}">`}</div>
      <input class="input ct-q" data-iq="${k}" inputmode="decimal" value="${esc(i.quantidade)}" placeholder="Qtd" aria-label="Quantidade de ${esc(nomeItem(i))}"><button class="icon-btn" data-tira="${k}" type="button" aria-label="Tirar ${esc(nomeItem(i))}">${ic("lixo", 17)}</button></div>`).join("") || '<div class="vazio">Marque as peças na lista.</div>';
    caixa.querySelectorAll("[data-iq]").forEach(inp => inp.addEventListener("input", () => {
      const i = COT.itens[+inp.dataset.iq]; i.quantidade = inp.value;
      const q = i.peca_id && lista.querySelector(`[data-cq="${i.peca_id}"]`); if (q) q.value = inp.value;
      contagem(); salvarCotacao();
    }));
    caixa.querySelectorAll("[data-im]").forEach(inp => inp.addEventListener("input", () => { COT.itens[+inp.dataset.im].detalhe = inp.value.trim().toUpperCase(); salvarCotacao(); }));
    caixa.querySelectorAll("[data-tira]").forEach(b => b.onclick = () => { COT.itens.splice(+b.dataset.tira, 1); salvarCotacao(); desenharItens(); desenharPecas(); });
    contagem();
  };
  const mudar = (p, quantidade) => {   // quantidade vazia ou zero tira a peça da cotação
    const i = daPeca(p.id);
    if (!(num(quantidade) > 0)) COT.itens = COT.itens.filter(x => x !== i);
    else if (i) i.quantidade = quantidade;
    else COT.itens.push({ peca_id: p.id, nome: p.nome, quantidade });
    salvarCotacao(); desenharItens();
  };
  // cadastra a peça e já põe na cotação; se ela estava lá sem cadastro, só liga uma na outra
  const cadastrar = nome => formPeca(null, { nome, aplicacao: (COT.itens.find(i => !i.peca_id && nome && norm(i.nome) === norm(nome)) || {}).detalhe || "" }, (p, quantidade) => {
    const solta = COT.itens.find(i => mesmoItem({ nome: p.nome, detalhe: p.aplicacao }, i));
    if (solta) Object.assign(solta, { peca_id: p.id, nome: p.nome, quantidade });
    else COT.itens.push({ peca_id: p.id, nome: p.nome, quantidade });
    UI.cotBusca = ""; salvarCotacao(true); render(); toast(`${p.nome} cadastrada e na cotação.`);
  }, true);
  const desenharPecas = () => {
    const t = UI.cotBusca.trim().toUpperCase(), pos = lista.scrollTop;
    lista.innerHTML = buscarPecas(t, Infinity).map(p => { const i = daPeca(p.id); return `<label class="li ct-li"><input type="checkbox" data-ck="${p.id}" ${i ? "checked" : ""}><div class="li-main"><b>${esc(p.nome)}</b><small>${esc(p.aplicacao || "—")} · estoque ${qt(p.estoque)}</small></div>
      <input class="input ct-q" data-cq="${p.id}" inputmode="decimal" value="${esc(i ? i.quantidade : "")}" placeholder="Qtd" aria-label="Quantidade de ${esc(p.nome)}"></label>`; }).join("")
      + (t ? `<button class="li" id="ct-cad" type="button"><span class="ico aju">+</span><div class="li-main"><b>Cadastrar “${esc(t)}”</b><small>cadastra a peça e põe na cotação</small></div></button><button class="li" id="ct-novo" type="button"><span class="ico ent">+</span><div class="li-main"><b>Pôr “${esc(t)}” na cotação</b><small>sem cadastrar a peça</small></div></button>` : "")
      || '<div class="vazio">Nenhuma peça cadastrada ainda.</div>';
    lista.scrollTop = pos;
    lista.querySelectorAll("[data-ck]").forEach(c => c.addEventListener("change", () => {
      const p = pecaPorId(c.dataset.ck), v = c.checked ? (precisaRepor(p) ? String(sugestao(p)) : "1") : "";
      lista.querySelector(`[data-cq="${p.id}"]`).value = v; mudar(p, v);
    }));
    lista.querySelectorAll("[data-cq]").forEach(q => q.addEventListener("input", () => {
      lista.querySelector(`[data-ck="${q.dataset.cq}"]`).checked = num(q.value) > 0; mudar(pecaPorId(q.dataset.cq), q.value);
    }));
    const cad = lista.querySelector("#ct-cad"); if (cad) cad.onclick = () => cadastrar(t);
    const novo = lista.querySelector("#ct-novo");
    if (novo) novo.onclick = () => {
      abrirModal("Peça só para cotação", `<form class="form" id="f-solta">
        <div class="field"><label>Nome da peça *</label><input class="input maiusc" name="nome" required maxlength="120" autocapitalize="characters" value="${esc(t)}"></div>
        <div class="field"><label>Modelo da moto</label><input class="input maiusc" name="moto" maxlength="120" autocapitalize="characters" autocomplete="off" placeholder="ex.: BIZ 125"></div>
        <div class="field"><label>Quantidade *</label><input class="input" name="q" required inputmode="decimal" value="1"></div>
        <p class="hint" style="margin:0">A peça entra só na cotação, sem ir para o cadastro.</p>
        <div class="acoes"><button class="btn" type="button" data-fechar>Cancelar</button><button class="btn primary" type="submit">Pôr na cotação</button></div></form>`, c => {
        const f = c.querySelector("#f-solta"); f.moto.focus();
        f.onsubmit = e => {
          e.preventDefault();
          const item = { peca_id: null, nome: f.nome.value.trim().toUpperCase(), detalhe: f.moto.value.trim().toUpperCase(), quantidade: f.q.value.trim() };
          if (!item.nome) return;
          if (!(num(item.quantidade) > 0)) return toast("Informe a quantidade.", true);
          const ja = COT.itens.find(x => mesmoItem(item, x));
          if (ja) Object.assign(ja, { quantidade: item.quantidade, detalhe: item.detalhe || ja.detalhe }); else COT.itens.push(item);
          UI.cotBusca = ""; el.querySelector("#ct-busca").value = ""; fecharModal(); salvarCotacao(); desenharItens(); desenharPecas();
          toast(ja ? `${item.nome} já estava na cotação: atualizei.` : `${item.nome} na cotação.`);
        };
      });
    };
  };
  desenharPecas(); desenharItens();
  lista.scrollTop = UI.cotRolagem; lista.addEventListener("scroll", () => { UI.cotRolagem = lista.scrollTop; });
  el.querySelector("#ct-busca").addEventListener("input", e => { UI.cotBusca = e.target.value; desenharPecas(); lista.scrollTop = 0; });
  el.querySelector("#ct-obs").addEventListener("input", e => { COT.observacao = e.target.value; contagem(); salvarCotacao(); });
  el.querySelector("#ct-nova").onclick = () => cadastrar(UI.cotBusca.trim().toUpperCase());
  el.querySelector("#ct-repor").onclick = () => {
    let n = 0; for (const p of repor) if (!daPeca(p.id)) { COT.itens.push({ peca_id: p.id, nome: p.nome, quantidade: String(sugestao(p)) }); n++; }
    salvarCotacao(); desenharItens(); desenharPecas(); toast(n ? `${n} peça(s) para repor na cotação.` : "Essas peças já estão na cotação.");
  };
  el.querySelector("#ct-zap").onclick = () => window.open("https://wa.me/?text=" + encodeURIComponent(textoCotacao()), "_blank");
  el.querySelector("#ct-xls").onclick = async () => {
    const b = el.querySelector("#ct-xls"); b.disabled = true;
    try { await baixarExcelCotacao(itensCotados(), COT.observacao.trim()); }
    catch (e) { toast("Não consegui gerar o Excel: " + (e.message || e), true); }
    b.disabled = false;
  };
  el.querySelector("#ct-ler").onclick = () => el.querySelector("#ct-arq").click();
  el.querySelector("#ct-arq").onchange = async e => {
    const f = e.target.files[0], b = el.querySelector("#ct-ler"); e.target.value = ""; if (!f) return;
    b.disabled = true;
    try { await pedidoPeloExcel(f); } catch (x) { toast("Planilha não lida: " + (x.message || x), true, 7000); }
    b.disabled = false;
  };
  el.querySelector("#ct-pdf").onclick = async () => {
    const b = el.querySelector("#ct-pdf"), l = itensCotados(); b.disabled = true;
    try {
      await baixarPDF({ arquivo: "COTAÇÃO DE PREÇO", titulo: "Cotação de preços", sub: "Favor preencher o preço de cada peça." + (COT.observacao ? " " + COT.observacao : ""),
        resumo: [["Data", fmtData(hoje())], ["Itens", String(l.length)]],
        tabelas: [{ cols: [["Peça"], ["Modelo da moto"], ["Qtd", "q"], ["Preço un. (R$)"], ["Total (R$)"]], linhas: l.map(i => [nomeItem(i), motoItem(i), num(i.quantidade), "", ""]) }] });
    } catch (e) { toast("Não consegui gerar o PDF: " + (e.message || e), true); }
    b.disabled = false;
  };
  el.querySelector("#ct-limpar").onclick = async () => {
    if (!(await confirmar("Limpar cotação", `Tirar os ${COT.itens.length} item(ns) da cotação? O pedido e o estoque não mudam.`, "Limpar cotação", true))) return;
    COT.itens = []; COT.observacao = ""; salvarCotacao(true); render();
  };
  // Usar duas vezes a mesma cotação não dobra nada: a quantidade do pedido fica igual à da cotação.
  el.querySelector("#ct-pedido").onclick = () => {
    const l = itensCotados(), outras = PED.itens.filter(x => !l.some(i => mesmoItem(i, x))).length;
    for (const i of l) {
      const ja = PED.itens.find(x => mesmoItem(i, x));
      if (ja) { ja.quantidade = i.quantidade; if (!ja.peca_id && i.detalhe) ja.detalhe = i.detalhe; }
      else PED.itens.push({ peca_id: i.peca_id, nome: i.nome, detalhe: i.detalhe || "", quantidade: i.quantidade, custo: "" });
    }
    salvarPedido(); UI.pedidoAba = "pedido"; render(); window.scrollTo(0, 0);
    toast(`${l.length} peça(s) no pedido. Agora confira a marca e ponha os preços.` + (outras ? ` O pedido já tinha mais ${outras} peça(s), que continuam nele.` : ""), false, 6000);
    const v = [...document.querySelectorAll("#pagina [data-c]")].find(x => !x.value); if (v) v.focus();
  };
}

PAGINAS.pedido = el => {
  if (UI.pedidoAba === "cotacao") return telaCotacao(el);
  const repor = S.pecas.filter(precisaRepor), proc = S.procuradas.filter(x => x.status === "pendente");
  const forn = [...new Set(S.movimentos.filter(m => m.fornecedor).map(m => m.fornecedor))];
  const n = PED.itens.length;
  el.innerHTML = cab("Pedido de compra", "Monte a lista do que comprar, mande para o fornecedor e, quando chegar, dê entrada de tudo de uma vez.",
    `<button class="btn" id="pd-pdf" type="button" ${n ? "" : "disabled"}>${ic("pdf", 17)} Baixar PDF</button><button class="btn" id="pd-zap" type="button" ${n ? "" : "disabled"}>${ic("zap", 17)} WhatsApp</button>`) + abasPedido() + `
  <div class="form-cols">
    <div class="stack">
      <div class="card card-pad"><div class="form">
        <div class="field"><label>Fornecedor</label><input class="input maiusc" id="pd-forn" list="dl-forn" autocapitalize="characters" placeholder="ex.: JC DISTRIBUIDORA" value="${esc(PED.fornecedor)}"></div>
        <datalist id="dl-forn">${forn.map(f => `<option value="${esc(f)}">`).join("")}</datalist>${listaMarcas()}
        <div class="field"><label>Observação</label><input class="input" id="pd-obs" placeholder="prazo, forma de pagamento…" value="${esc(PED.observacao)}"></div>
      </div></div>
      <div class="card card-pad"><div class="form">
        <div class="field"><label for="pd-peca">Adicionar peça</label><input class="input maiusc" id="pd-peca" autocomplete="off" autocapitalize="characters" placeholder="Digite nome, marca ou moto"></div>
        <div style="display:flex;flex-wrap:wrap;gap:8px">
          <button class="btn" style="flex:1 1 150px" id="pd-repor" type="button" ${repor.length ? "" : "disabled"}>${ic("caixa", 17)} Peças para repor (${repor.length})</button>
          <button class="btn" style="flex:1 1 150px" id="pd-proc" type="button" ${proc.length ? "" : "disabled"}>${ic("procura", 17)} Procuradas (${proc.length})</button>
        </div>
        <span class="hint">Peças para repor entram com a quantidade sugerida (o dobro do mínimo menos o estoque). Peça que não está cadastrada também pode entrar no pedido.</span>
      </div></div>
    </div>
    <div class="card carrinho"><div class="card-head"><h2>Itens do pedido</h2><small>${n} item(ns)</small></div>
      ${pedidoNoBanco ? "" : `<div class="erro" style="margin:10px 14px">Este pedido está guardado só neste aparelho: falta rodar no Supabase o arquivo supabase/06-pedidos.sql.</div>`}
      <div class="lista">${PED.itens.map((i, k) => `<div class="li"><div class="li-main"><b>${esc(nomeItem(i))}</b><small>${esc(motoItem(i) || "—")}${i.peca_id && pecaPorId(i.peca_id) ? ` · estoque ${qt(pecaPorId(i.peca_id).estoque)}` : " · não cadastrada"}</small>
          <input class="input maiusc" data-m="${k}" list="dl-marca" autocapitalize="characters" style="margin-top:6px" value="${esc(marcaItem(i))}" aria-label="Marca" placeholder="Marca">
          <div class="row2" style="margin-top:6px"><input class="input" data-q="${k}" inputmode="decimal" value="${esc(i.quantidade)}" aria-label="Quantidade" placeholder="Qtd"><input class="input" data-c="${k}" inputmode="decimal" value="${esc(i.custo)}" aria-label="Custo unitário" placeholder="Custo un. R$"></div></div>
        <div class="li-side"><b data-sub="${k}">${brl(num(i.quantidade) * num(i.custo))}</b></div><button class="icon-btn" data-tira="${k}" type="button" aria-label="Tirar">${ic("lixo", 17)}</button></div>`).join("") || '<div class="vazio">Nenhuma peça ainda.</div>'}</div>
      ${n ? `<div class="card-pad" style="border-top:1px solid var(--border)"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px"><div><b>Total estimado</b><small id="pd-sem" class="hint" style="display:block">${semPreco()}</small></div><b id="pd-total" style="font-size:18px">${brl(totalPedido())}</b></div>
        <button class="btn primary block" id="pd-chegou" type="button">${ic("entrada", 18)} Pedido chegou: dar entrada</button>
        <button class="btn ghost block" id="pd-limpar" type="button" style="margin-top:8px">${ic("lixo", 17)} Limpar pedido</button></div>` : ""}
    </div>
  </div>`;
  ligarAbasPedido(el);
  el.querySelector("#pd-forn").addEventListener("input", e => { PED.fornecedor = e.target.value.toUpperCase(); salvarPedido(); });
  el.querySelector("#pd-obs").addEventListener("input", e => { PED.observacao = e.target.value; salvarPedido(); });
  ligarBusca(el.querySelector("#pd-peca"), t => {
    const r = buscarPecas(t).map(sugPeca);
    if (t.trim()) r.push({ cls: "novo", novo: t.trim().toUpperCase(), html: `<span>+ Pôr “${esc(t.trim().toUpperCase())}” no pedido (peça não cadastrada)</span>` });
    return r;
  }, o => {
    const p = o.valor;
    addPedido(o.novo ? { peca_id: null, nome: o.novo, detalhe: "", quantidade: "1", custo: "" } : { peca_id: p.id, nome: p.nome, quantidade: precisaRepor(p) ? String(sugestao(p)) : "1", custo: vNum(p.custo) });
    salvarPedido(); render(); const i = $("pd-peca"); i && i.focus();
  });
  el.querySelector("#pd-repor").onclick = () => {
    let novos = 0; for (const p of repor) if (!PED.itens.some(x => x.peca_id === p.id)) { PED.itens.push({ peca_id: p.id, nome: p.nome, quantidade: String(sugestao(p)), custo: vNum(p.custo) }); novos++; }
    salvarPedido(); render(); toast(novos ? `${novos} peça(s) para repor no pedido.` : "Essas peças já estão no pedido.");
  };
  el.querySelector("#pd-proc").onclick = () => {
    let novos = 0;
    for (const x of proc) { const p = x.peca_id && pecaPorId(x.peca_id);
      if (addPedido(p ? { peca_id: p.id, nome: p.nome, quantidade: vNum(x.quantidade) || "1", custo: vNum(p.custo) } : { peca_id: null, nome: String(x.descricao).toUpperCase(), detalhe: x.aplicacao || "", quantidade: vNum(x.quantidade) || "1", custo: "" })) novos++; }
    salvarPedido(); render(); toast(novos ? `${novos} peça(s) procurada(s) no pedido.` : "As procuradas já estão no pedido (quantidade somada).");
  };
  const atualizaTotal = k => { const i = PED.itens[k]; el.querySelector(`[data-sub="${k}"]`).textContent = brl(num(i.quantidade) * num(i.custo)); el.querySelector("#pd-total").textContent = brl(totalPedido()); el.querySelector("#pd-sem").textContent = semPreco(); salvarPedido(); };
  el.querySelectorAll("[data-q]").forEach(inp => inp.addEventListener("input", () => { PED.itens[+inp.dataset.q].quantidade = inp.value; atualizaTotal(+inp.dataset.q); }));
  el.querySelectorAll("[data-m]").forEach(inp => inp.addEventListener("input", () => { PED.itens[+inp.dataset.m].marca = inp.value.toUpperCase(); salvarPedido(); }));
  el.querySelectorAll("[data-c]").forEach(inp => inp.addEventListener("input", () => { PED.itens[+inp.dataset.c].custo = inp.value; atualizaTotal(+inp.dataset.c); }));
  el.querySelectorAll("[data-tira]").forEach(b => b.onclick = () => { PED.itens.splice(+b.dataset.tira, 1); salvarPedido(); render(); });
  if (!n) return;
  el.querySelector("#pd-limpar").onclick = async () => {
    if (!(await confirmar("Limpar pedido", `Tirar os ${n} item(ns) do pedido? O estoque não muda.`, "Limpar pedido", true))) return;
    PED.itens = []; PED.fornecedor = ""; PED.observacao = ""; await salvarPedido(true); PED = pedidoVazio(); render();
  };
  el.querySelector("#pd-zap").onclick = () => window.open("https://wa.me/?text=" + encodeURIComponent(textoPedido()), "_blank");
  el.querySelector("#pd-pdf").onclick = async () => {
    const b = el.querySelector("#pd-pdf"); b.disabled = true;
    try {
      await baixarPDF({ titulo: "Pedido de compra", sub: (PED.fornecedor ? "Fornecedor: " + PED.fornecedor : "Fornecedor não informado") + (PED.observacao ? " · " + PED.observacao : ""),
        resumo: [["Fornecedor", PED.fornecedor || "—"], ["Itens", String(n)], ["Total estimado", brl(totalPedido())]],
        tabelas: [{ cols: [["Peça"], ["Marca"], ["Modelo da moto"], ["Qtd", "q"], ["Custo un.", "r"], ["Subtotal", "r"]],
          linhas: PED.itens.map(i => [nomeItem(i), marcaItem(i), motoItem(i), num(i.quantidade), num(i.custo) || null, r2(num(i.quantidade) * num(i.custo)) || null]),
          rodape: ["Total", "", "", PED.itens.reduce((s, i) => s + num(i.quantidade), 0), "", totalPedido()] }] });
    } catch (e) { toast("Não consegui gerar o PDF: " + (e.message || e), true); }
    b.disabled = false;
  };
  el.querySelector("#pd-chegou").onclick = async () => {
    const ok = PED.itens.filter(i => i.peca_id && pecaPorId(i.peca_id) && num(i.quantidade) > 0);
    const fora = PED.itens.filter(i => !ok.includes(i));
    if (!ok.length) return toast("Nenhum item cadastrado com quantidade para dar entrada. Cadastre a peça em Entrada de peças.", true, 6000);
    const txt = `Dar entrada de <b>${ok.length} peça(s)</b>${PED.fornecedor ? ` do fornecedor <b>${esc(PED.fornecedor)}</b>` : ""}, com a quantidade e o custo do pedido?`
      + (fora.length ? `<br><br>Ficam no pedido, sem entrada (não cadastradas ou sem quantidade): ${fora.map(i => esc(nomeItem(i))).join(", ")}.` : "");
    const marcaNova = i => { const m = String(i.marca || "").trim(); return m && m !== (pecaPorId(i.peca_id).marca || "") ? m : ""; };
    const trocas = ok.filter(marcaNova).map(i => `${esc(nomeItem(i))}: ${esc(pecaPorId(i.peca_id).marca || "sem marca")} → ${esc(marcaNova(i))}`).join(", ");
    const sem = ok.filter(i => !(num(i.custo) > 0)).length;
    if (!(await confirmar("Pedido chegou", txt + (sem ? `<br><br><b>${sem} peça(s) sem preço</b> entram com o custo que já está no cadastro.` : "") + (trocas ? `<br><br><b>A marca muda no cadastro:</b> ${trocas}.` : ""), "Dar entrada"))) return;
    if (pedidoNoBanco) await salvarPedido(true);   // termina de guardar o que acabou de ser digitado
    const fornecedor = PED.fornecedor.trim() || null;
    const gravou = await gravarE(async () => {
      for (const i of ok) { const p = pecaPorId(i.peca_id);
        await B.inserir("movimentos", { peca_id: p.id, peca_nome: p.nome, tipo: "entrada", quantidade: num(i.quantidade), custo_unit: num(i.custo) || p.custo || 0,
          fornecedor, observacao: "Pedido de compra", data: hoje() });
        const m = marcaNova(i); if (m) await B.atualizar("pecas", p.id, { marca: m, atualizado_em: new Date().toISOString() }); }
    }, `Entrada de ${ok.length} peça(s) feita.`);
    if (!gravou) return;
    for (const i of ok) {   // procurada que chegou vira comprada
      const x = S.procuradas.find(y => y.status === "pendente" && (y.peca_id === i.peca_id || norm(y.descricao) === norm(nomeItem(i))));
      if (x) await gravarE(() => B.atualizar("procuradas", x.id, { status: "comprada", peca_id: i.peca_id }));
    }
    PED.itens = fora;
    if (fora.length) await salvarPedido(true);
    else {   // tudo recebido: o pedido fica no banco como histórico (status recebido)
      if (pedidoNoBanco && PED.id) { const id = PED.id, t = new Date().toISOString(); await gravarE(() => B.atualizar("pedidos", id, { status: "recebido", recebido_em: t, atualizado_em: t })); }
      else gravar(CHAVE_PEDIDO, null);
      PED = pedidoVazio();
    }
    render();

  };
};

// --- Saída / venda ---
PAGINAS.saida = el => {
  const V = UI.saida;
  const cli = V.cliente_id && S.clientes.find(c => c.id === V.cliente_id);
  const p = V.peca_id && pecaPorId(V.peca_id);
  const noCarrinho = id => V.itens.filter(i => i.peca_id === id).reduce((s, i) => s + i.quantidade, 0);
  const totPecas = V.itens.reduce((s, i) => s + i.quantidade * i.preco_unit, 0);
  const custo = V.itens.reduce((s, i) => s + i.quantidade * ((pecaPorId(i.peca_id) || {}).custo || 0), 0);
  const total = totPecas + num(V.mao_de_obra) - num(V.desconto);
  const lucro = totPecas - custo + num(V.mao_de_obra) - num(V.desconto);
  el.innerHTML = cab("Saída de peças / venda", "Informe o cliente e as peças que ele levou. O estoque baixa na hora.") + `
  <div class="form-cols">
    <div class="stack">
      <div class="card card-pad"><div class="form">
        ${cli ? `<div class="field"><span class="label">Cliente *</span><div class="escolhida"><div><b>${esc(cli.nome)}</b><small>${esc([cli.moto, cli.telefone].filter(Boolean).join(" · ") || "cliente cadastrado")}</small></div><button class="btn sm" type="button" id="s-cli-trocar">Trocar</button></div></div>`
          : `<div class="field"><label for="s-cli">Cliente *</label><input class="input" id="s-cli" data-k="cliente_nome" autocomplete="off" placeholder="Nome do cliente"></div>
             <div class="field" id="s-cli-novo"><label>Moto</label><input class="input" data-k="moto" placeholder="ex.: CG 160 2020"></div>`}
      </div></div>
      <div class="card card-pad"><form class="form" id="f-item">
        ${campoPeca("s-peca", V.peca_id, "Peça")}
        ${p && p.estoque - noCarrinho(p.id) <= 0 ? `<div class="erro">Sem estoque desta peça. <button class="btn sm" type="button" id="s-procurada">Anotar como procurada</button></div>` : ""}
        <div class="row2"><div class="field"><label>Quantidade</label><input class="input grande" data-k="quantidade" inputmode="decimal"></div>
          <div class="field"><label>Preço unitário (R$)</label><input class="input grande" data-k="preco_unit" inputmode="decimal" placeholder="0,00"></div></div>
        <button class="btn block" type="submit">${ic("mais2", 18)} Adicionar peça</button>
      </form></div>
    </div>
    <div class="card carrinho"><div class="card-head"><h2>Peças desta saída</h2><small>${V.itens.length} item(ns)</small></div>
      <div class="lista">${V.itens.map((i, k) => `<div class="li"><div class="li-main"><b>${esc(i.peca_nome)}</b><small>${qt(i.quantidade)} × ${brl(i.preco_unit)}</small></div><div class="li-side"><b>${brl(i.quantidade * i.preco_unit)}</b></div><button class="icon-btn" data-tira="${k}" type="button" aria-label="Tirar">${ic("lixo", 17)}</button></div>`).join("") || '<div class="vazio">Nenhuma peça ainda.</div>'}</div>
      <div class="card-pad form" style="border-top:1px solid var(--border)">
        <div class="row2"><div class="field"><label>Mão de obra (R$)</label><input class="input" data-k="mao_de_obra" inputmode="decimal" placeholder="0,00"></div>
          <div class="field"><label>Desconto (R$)</label><input class="input" data-k="desconto" inputmode="decimal" placeholder="0,00"></div></div>
        <div class="row2"><div class="field"><label>Pagamento</label><select class="input" data-k="forma">${FORMAS.map(x => `<option>${x}</option>`).join("")}</select></div>
          <div class="field"><label>Data</label><input class="input" type="date" data-k="data"></div></div>
        <div class="field"><label>Observação</label><input class="input" data-k="observacao" placeholder="ex.: placa, serviço feito"></div>
      </div>
      <div class="totais"><div><span>Peças</span><span id="t-pecas">${brl(totPecas)}</span></div><div><span>Lucro estimado</span><span id="t-lucro">${brl(lucro)}</span></div>
        <div class="total"><span>Total</span><span id="t-total">${brl(total)}</span></div>
        <button class="btn primary block" id="s-fim" type="button" style="margin-top:6px"${V.itens.length ? "" : " disabled"}>${ic("saida", 18)} Finalizar saída</button></div>
    </div>
  </div>
  <div class="card" style="margin-top:16px"><div class="card-head"><h2>Saídas recentes</h2><small>toque para ver ou cancelar</small></div><div class="lista">${S.vendas.slice(0, 12).map(liVenda).join("") || '<div class="vazio">Nenhuma saída ainda.</div>'}</div></div>`;
  ligar(el, V);
  ligarPainelBotoes(el);
  const atualizaTot = () => {
    const t = totPecas + num(V.mao_de_obra) - num(V.desconto), l = totPecas - custo + num(V.mao_de_obra) - num(V.desconto);
    el.querySelector("#t-total").textContent = brl(t); el.querySelector("#t-lucro").textContent = brl(l);
  };
  el.querySelectorAll("[data-k=mao_de_obra],[data-k=desconto]").forEach(i => i.addEventListener("input", atualizaTot));
  // cliente
  if (cli) el.querySelector("#s-cli-trocar").onclick = () => { Object.assign(V, { cliente_id: null, cliente_nome: "", telefone: "", moto: "" }); render(); };
  else ligarBusca(el.querySelector("#s-cli"), t => {
    const n = norm(t); if (!n) return [];
    return S.clientes.filter(c => norm([c.nome, c.moto, c.telefone, c.placa].join(" ")).includes(n)).slice(0, 8)
      .map(c => ({ valor: c, html: `<span><b>${esc(c.nome)}</b><small>${esc([c.moto, c.telefone].filter(Boolean).join(" · ") || "—")}</small></span>` }));
  }, o => { V.cliente_id = o.valor.id; V.cliente_nome = o.valor.nome; render(); });
  // peça
  const escolher = pp => { V.peca_id = pp.id; V.preco_unit = pp.preco_venda ? String(pp.preco_venda).replace(".", ",") : ""; V.quantidade = "1"; render(); (() => { const q = el.querySelector("#f-item [data-k=quantidade]"); q && q.select(); })(); };
  if (!p) ligarBusca(el.querySelector("#s-peca"), t => {
    const r = buscarPecas(t).map(sugPeca);
    if (t.trim() && !r.length) r.push({ cls: "novo", proc: t.trim(), html: `<span>Não temos “${esc(t.trim())}” — anotar como procurada</span>` });
    return r;
  }, o => (o.proc ? anotarProcurada(o.proc) : escolher(o.valor)));
  else el.querySelector("#s-peca-trocar").onclick = () => { V.peca_id = null; render(); el.querySelector("#s-peca").focus(); };
  const bp = el.querySelector("#s-procurada"); if (bp) bp.onclick = () => anotarProcurada(p.nome, p.aplicacao);
  function anotarProcurada(desc, apl) {
    Object.assign(UI.procura, { descricao: desc, aplicacao: apl || V.moto || "", cliente: V.cliente_nome || (cli && cli.nome) || "", telefone: V.telefone || (cli && cli.telefone) || "" });
    V.peca_id = null; irPara("procuradas");
  }
  el.querySelector("#f-item").onsubmit = e => {
    e.preventDefault();
    const pp = V.peca_id && pecaPorId(V.peca_id);
    if (!pp) return toast("Escolha a peça.", true);
    const q = num(V.quantidade); if (q <= 0) return toast("Informe a quantidade.", true);
    const livre = pp.estoque - noCarrinho(pp.id);
    if (q > livre) return toast(`Só tem ${qt(livre)} ${pp.unidade} de ${pp.nome} no estoque.`, true, 5000);
    V.itens.push({ peca_id: pp.id, peca_nome: pp.nome, quantidade: q, preco_unit: num(V.preco_unit) });
    Object.assign(V, { peca_id: null, quantidade: "1", preco_unit: "" });
    render(); (() => { const i = $("s-peca"); i && i.focus(); })();
  };
  el.querySelectorAll("[data-tira]").forEach(b => b.onclick = () => { V.itens.splice(+b.dataset.tira, 1); render(); });
  el.querySelector("#s-fim").onclick = async () => {
    const nome = (cli ? cli.nome : V.cliente_nome).trim();
    if (!nome) { toast("Informe o cliente.", true); const c = $("s-cli"); c && c.focus(); return; }
    // nome digitado igual a um cliente cadastrado: usa o cadastro em vez de duplicar
    let cid = V.cliente_id;
    if (!cid) { const ig = S.clientes.find(c => norm(c.nome) === norm(nome)); if (ig) cid = ig.id; }
    const btn = el.querySelector("#s-fim"); btn.disabled = true;
    const id = await gravarE(() => B.rpc("jj_registrar_venda", {
      p_cliente_id: cid || null, p_cliente_nome: nome, p_telefone: V.telefone || null, p_moto: V.moto || null,
      p_itens: V.itens.map(i => ({ peca_id: i.peca_id, quantidade: i.quantidade, preco_unit: i.preco_unit })),
      p_mao_de_obra: num(V.mao_de_obra), p_desconto: num(V.desconto), p_forma: V.forma, p_observacao: V.observacao || null, p_data: V.data || hoje() }), "Saída registrada.");
    if (id) {
      UI.saida = { cliente_id: null, cliente_nome: "", telefone: "", moto: "", itens: [], peca_id: null, quantidade: "1", preco_unit: "", mao_de_obra: "", desconto: "", forma: "Pix", data: hoje(), observacao: "" };
      render();
      const v = S.vendas.find(x => x.id === id); if (v) detalheVenda(v);
    } else btn.disabled = false;
  };
};

function textoVenda(v) {
  return `*JJ Motos* — Jeferson e Joãozinho\nVenda nº ${v.numero} · ${fmtData(v.data)}\nCliente: ${v.cliente_nome}\n\n`
    + (v.itens || []).map(i => `${qt(i.quantidade)} × ${i.peca_nome} — ${brl(i.quantidade * i.preco_unit)}`).join("\n")
    + (v.mao_de_obra ? `\nMão de obra — ${brl(v.mao_de_obra)}` : "") + (v.desconto ? `\nDesconto — −${brl(v.desconto)}` : "")
    + `\n\n*Total: ${brl(totalVenda(v))}* (${v.forma_pagamento})`;
}
function detalheVenda(v) {
  const c = S.clientes.find(x => x.id === v.cliente_id);
  const zap = c && c.telefone ? linkZap(c.telefone, textoVenda(v)) : "";
  abrirModal(`Venda nº ${v.numero}`, `<p style="margin:0 0 12px"><b>${esc(v.cliente_nome)}</b>${c && c.moto ? " · " + esc(c.moto) : ""}<br><span class="muted">${fmtData(v.data)} · ${esc(v.forma_pagamento)}${v.usuario ? " · lançado por " + esc(String(v.usuario).split("@")[0]) : ""}</span>${v.cancelada ? ' <span class="pill gray">Cancelada</span>' : ""}</p>
    <div class="card"><table class="tab tab-venda"><thead><tr><th>Peça</th><th class="n">Qtd</th><th class="n">Unit.</th><th class="n">Total</th></tr></thead><tbody>
    ${(v.itens || []).map(i => `<tr><td>${esc(i.peca_nome)}</td><td class="n">${qt(i.quantidade)}</td><td class="n">${brl(i.preco_unit)}</td><td class="n">${brl(i.quantidade * i.preco_unit)}</td></tr>`).join("")}
    ${v.mao_de_obra ? `<tr><td colspan="3">Mão de obra</td><td class="n">${brl(v.mao_de_obra)}</td></tr>` : ""}${v.desconto ? `<tr><td colspan="3">Desconto</td><td class="n">−${brl(v.desconto)}</td></tr>` : ""}
    </tbody><tfoot><tr><td colspan="3">Total</td><td class="n">${brl(totalVenda(v))}</td></tr></tfoot></table></div>
    <p class="muted" style="margin:10px 0 0;font-size:13px">Custo das peças ${brl(v.custo_pecas)} · lucro ${brl(lucroVenda(v))}${v.observacao ? "<br>Obs.: " + esc(v.observacao) : ""}</p>
    <div class="acoes" style="margin-top:14px">${zap ? `<a class="btn green" href="${esc(zap)}" target="_blank" rel="noopener">${ic("zap", 17)} Enviar no WhatsApp</a>` : ""}<button class="btn" id="v-copiar" type="button">Copiar resumo</button>
    ${v.cancelada ? "" : `<button class="btn danger" id="v-cancelar" type="button">Cancelar venda</button>`}</div>`, cc => {
    cc.querySelector("#v-copiar").onclick = async () => { try { await navigator.clipboard.writeText(textoVenda(v).replace(/\*/g, "")); toast("Resumo copiado."); } catch { toast("Não consegui copiar.", true); } };
    const bc = cc.querySelector("#v-cancelar");
    if (bc) bc.onclick = async () => {
      if (!(await confirmar("Cancelar venda", `As peças da venda nº ${v.numero} (${esc(v.cliente_nome)}) voltam para o estoque e ela sai do lucro.`, "Cancelar venda", true))) return;
      if (await gravarE(() => B.rpc("jj_cancelar_venda", { p_venda: v.id }), "Venda cancelada; peças devolvidas ao estoque.")) render();
    };
  });
}

// --- Peças procuradas ---
PAGINAS.procuradas = el => {
  const F = UI.procura;
  const lista = S.procuradas.filter(p => UI.procFiltro === "todas" || p.status === UI.procFiltro)
    .sort((a, b) => (a.status === "pendente" ? b.vezes - a.vezes : 0) || String(b.ultima_procura).localeCompare(String(a.ultima_procura)));
  const conta = s => S.procuradas.filter(p => s === "todas" || p.status === s).length;
  el.innerHTML = cab("Peças procuradas", "O cliente pediu e não tinha? Anote aqui para comprar depois.") + `
  <div class="form-cols">
    <div class="card card-pad"><form class="form" id="f-proc">
      <div class="field"><label>Peça procurada *</label><input class="input maiusc" data-k="descricao" id="p-desc" required maxlength="160" autocomplete="off" autocapitalize="characters" placeholder="ex.: Retrovisor esquerdo"></div>
      <p class="hint" id="p-tem" style="margin:-6px 0 0"></p>
      <div class="row2"><div class="field"><label>Moto / modelo</label><input class="input" data-k="aplicacao" placeholder="ex.: Fan 160"></div>
        <div class="field"><label>Quantidade</label><input class="input" data-k="quantidade" inputmode="decimal"></div></div>
      <div class="field"><label>Cliente</label><input class="input" data-k="cliente" list="dl-cli"></div>
      <datalist id="dl-cli">${S.clientes.map(c => `<option value="${esc(c.nome)}">`).join("")}</datalist>
      <div class="field"><label>Observação</label><input class="input" data-k="observacao"></div>
      <button class="btn primary block" type="submit">${ic("procura", 18)} Anotar peça procurada</button>
      <p class="hint" style="margin:0">Se a mesma peça já estiver na lista, ela só ganha mais uma procura.</p>
    </form></div>
    <div class="card"><div class="card-head" style="flex-wrap:wrap"><div class="chips">${[["pendente", "Pendentes"], ["comprada", "Compradas"], ["descartada", "Descartadas"], ["todas", "Todas"]].map(([k, n]) => `<button class="chip" data-f="${k}" aria-pressed="${UI.procFiltro === k}" type="button">${n} (${conta(k)})</button>`).join("")}</div></div>
      <div class="lista">${lista.map(p => `<div class="li" style="flex-wrap:wrap"><span class="ico pro">${p.vezes}×</span><div class="li-main"><b>${esc(p.descricao)}${p.aplicacao ? ` <span class="muted" style="font-weight:600">· ${esc(p.aplicacao)}</span>` : ""}</b>
        <small>${qt(p.quantidade)} un · ${esc([p.cliente, p.telefone].filter(Boolean).join(" ") || "sem cliente")} · ${fmtData(p.data)}${p.ultima_procura !== p.data ? " a " + fmtData(p.ultima_procura) : ""}</small>${p.observacao ? `<small>${esc(p.observacao)}</small>` : ""}</div>
        <div class="li-side li-acoes" style="display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end">${p.status === "pendente"
          ? `<button class="btn sm green" data-comprou="${p.id}" type="button">Chegou · dar entrada</button><button class="btn sm" data-desc="${p.id}" type="button">Descartar</button>`
          : `<span class="pill ${p.status === "comprada" ? "green" : "gray"}">${p.status === "comprada" ? "Comprada" : "Descartada"}</span>${p.telefone && p.status === "comprada" ? `<a class="btn sm green" target="_blank" rel="noopener" href="${esc(linkZap(p.telefone, `Olá${p.cliente ? " " + p.cliente : ""}! Aqui é da JJ Motos. A peça que você procurou (${p.descricao}) já chegou.`))}">${ic("zap", 15)} Avisar</a>` : ""}<button class="btn sm" data-volta="${p.id}" type="button">Voltar p/ pendente</button>`}
          <button class="btn sm ghost" data-exc="${p.id}" type="button" aria-label="Excluir">${ic("lixo", 15)}</button></div></div>`).join("") || '<div class="vazio">Nada por aqui.</div>'}</div></div>
  </div>`;
  const f = el.querySelector("#f-proc"); ligar(f, F);
  const tem = () => {
    const t = norm(F.descricao); const h = el.querySelector("#p-tem");
    const achou = t.length >= 3 ? ativas().filter(p => norm(p.nome).includes(t) && p.estoque > 0).slice(0, 3) : [];
    h.innerHTML = achou.length ? "Temos no estoque: " + achou.map(p => `<b>${esc(p.nome)}</b> (${qt(p.estoque)})`).join(", ") : "";
  };
  el.querySelector("#p-desc").addEventListener("input", tem); tem();
  f.onsubmit = async e => {
    e.preventDefault();
    if (!F.descricao.trim()) return;
    const ok = await gravarE(() => B.rpc("jj_registrar_procura", { p_descricao: String(F.descricao || "").trim().toUpperCase(), p_aplicacao: F.aplicacao || null, p_quantidade: num(F.quantidade) || 1,
      p_cliente: F.cliente || null, p_telefone: F.telefone || null, p_observacao: F.observacao || null }), "Peça procurada anotada.");
    if (ok) { UI.procura = { descricao: "", aplicacao: "", quantidade: "1", cliente: "", telefone: "", observacao: "" }; UI.procFiltro = "pendente"; render(); }
  };
  el.querySelectorAll("[data-f]").forEach(b => b.onclick = () => { UI.procFiltro = b.dataset.f; render(); });
  const achar = id => S.procuradas.find(p => p.id === id);
  el.querySelectorAll("[data-desc]").forEach(b => b.onclick = async () => { if (await gravarE(() => B.atualizar("procuradas", b.dataset.desc, { status: "descartada" }), "Descartada.")) render(); });
  el.querySelectorAll("[data-volta]").forEach(b => b.onclick = async () => { if (await gravarE(() => B.atualizar("procuradas", b.dataset.volta, { status: "pendente" }), "Voltou para pendentes.")) render(); });
  el.querySelectorAll("[data-exc]").forEach(b => b.onclick = async () => {
    const p = achar(b.dataset.exc);
    if (!(await confirmar("Excluir da lista", `Apagar <b>${esc(p.descricao)}</b> da lista de procuradas? Não dá para desfazer.`, "Excluir", true))) return;
    if (await gravarE(() => B.excluir("procuradas", p.id), "Excluída.")) render();
  });
  el.querySelectorAll("[data-comprou]").forEach(b => b.onclick = () => {
    const pr = achar(b.dataset.comprou);
    const peca = (pr.peca_id && pecaPorId(pr.peca_id)) || ativas().find(x => norm(x.nome) === norm(pr.descricao));
    const vai = pp => { UI.entrada.peca_id = pp.id; UI.entrada.quantidade = String(pr.quantidade).replace(".", ","); UI.entrada.custo_unit = pp.custo ? String(pp.custo).replace(".", ",") : ""; irPara("entrada"); };
    if (peca) vai(peca);
    else formPeca(null, { nome: pr.descricao, aplicacao: pr.aplicacao || "" }, vai);
  });
};

// --- Estoque de peças ---
PAGINAS.pecas = el => {
  const t = norm(UI.pecasBusca);
  const filtroF = { todas: p => p.ativo !== false, repor: precisaRepor, zeradas: zerada, desativadas: p => p.ativo === false }[UI.pecasFiltro];
  const lista = S.pecas.filter(filtroF)
    .filter(p => !t || norm([p.nome, p.marca, p.aplicacao].join(" ")).includes(t));
  const n = k => S.pecas.filter({ todas: p => p.ativo !== false, repor: precisaRepor, zeradas: zerada, desativadas: p => p.ativo === false }[k]).length;
  el.innerHTML = cab("Estoque de peças", "Tudo o que está cadastrado, com saldo, mínimo e preços.", `<a class="btn" href="#/precos">${ic("preco", 17)} Preços de venda</a><button class="btn primary" id="pc-nova" type="button">${ic("mais2", 17)} Cadastrar peça</button>`) + `
  <div class="filtros"><div class="field" style="flex:1;min-width:200px"><label>Buscar</label><input class="input" id="pc-busca" placeholder="nome, marca, moto" value="${esc(UI.pecasBusca)}"></div></div>
  <div class="chips" style="margin-bottom:12px">${[["todas", "Todas"], ["repor", "Precisa repor"], ["zeradas", "Zeradas"], ["desativadas", "Desativadas"]].map(([k, nn]) => `<button class="chip" data-f="${k}" aria-pressed="${UI.pecasFiltro === k}" type="button">${nn} (${n(k)})</button>`).join("")}</div>
  <div class="card" id="pc-lista"></div>`;
  const desenhar = () => {
    const tt = norm(UI.pecasBusca);
    const l = lista.filter(p => !tt || norm([p.nome, p.marca, p.aplicacao].join(" ")).includes(tt));
    el.querySelector("#pc-lista").innerHTML = l.length ? `<div class="tabela-wrap esconde-cel"><table class="tab"><thead><tr><th>Peça</th><th class="n">Estoque</th><th class="n">Mínimo</th><th class="n">Custo</th><th class="n">Venda</th><th class="n">Valor estoque</th><th></th></tr></thead><tbody>
      ${l.map(p => `<tr class="clic" data-peca="${p.id}"><td><b>${esc(p.nome)}</b><small>${esc([p.marca, p.aplicacao].filter(Boolean).join(" · "))}</small></td><td class="n"><b>${qt(p.estoque)}</b> ${esc(p.unidade)}</td><td class="n">${qt(p.estoque_minimo)}</td><td class="n">${brl(p.custo)}</td><td class="n">${brl(p.preco_venda)}</td><td class="n">${brl(Math.max(p.estoque, 0) * p.custo)}</td><td>${situacao(p)}</td></tr>`).join("")}
      </tbody></table></div><div class="lista so-cel">${l.map(p => `<button class="li" data-peca="${p.id}" type="button"><div class="li-main"><b>${esc(p.nome)}</b><small>${esc([p.marca, p.aplicacao].filter(Boolean).join(" · ") || "—")}</small></div><div class="li-side"><b>${qt(p.estoque)} ${esc(p.unidade)}</b><small>${situacao(p)}</small></div></button>`).join("")}</div>`
      : `<div class="vazio">${S.pecas.length ? "Nenhuma peça neste filtro." : "Nenhuma peça cadastrada ainda. Toque em “Cadastrar peça”."}</div>`;
    el.querySelectorAll("#pc-lista [data-peca]").forEach(b => b.onclick = () => detalhePeca(pecaPorId(b.dataset.peca)));
  };
  desenhar();
  el.querySelector("#pc-busca").addEventListener("input", e => { UI.pecasBusca = e.target.value; desenhar(); });
  el.querySelectorAll("[data-f]").forEach(b => b.onclick = () => { UI.pecasFiltro = b.dataset.f; render(); });
  el.querySelector("#pc-nova").onclick = () => formPeca(null);
};

// --- Preços de venda ---
PAGINAS.precos = el => {
  const R = UI.precos;
  el.innerHTML = cab("Preços de venda", "Ajuste o preço de cada peça. O lucro é o preço de venda menos o custo médio.",
    `<button class="btn primary" id="pr-salvar" type="button" disabled>Salvar preços</button>`) + `
  <div class="filtros"><div class="field" style="flex:1;min-width:200px"><label>Buscar</label><input class="input" id="pr-busca" placeholder="nome, marca, moto" value="${esc(R.busca)}"></div></div>
  <div class="card card-pad filtros" style="align-items:end">
    <div class="field" style="min-width:150px"><label>Preço = custo + (%)</label><input class="input" id="pr-acr" inputmode="decimal" placeholder="ex.: 60" value="${esc(R.acrescimo)}"></div>
    <button class="btn" id="pr-aplicar" type="button">Aplicar nas peças da lista</button>
    <span class="hint" style="flex:1;min-width:200px">Preenche o novo preço das peças mostradas abaixo (só as que têm custo). Confira e toque em Salvar preços.</span>
  </div>
  <div class="card"><div class="lista" id="pr-lista"></div></div>`;
  const visiveis = () => { const t = norm(R.busca); return ativas().filter(p => (!t || norm([p.nome, p.marca, p.aplicacao].join(" ")).includes(t))); };
  const alterados = () => Object.entries(R.novos).filter(([id, v]) => { const p = pecaPorId(id); return p && v !== "" && r2(num(v)) !== r2(p.preco_venda); });
  const linhaInfo = p => {
    const v = R.novos[p.id] !== undefined && R.novos[p.id] !== "" ? num(R.novos[p.id]) : p.preco_venda;
    return v > 0 ? `lucro ${brl(v - p.custo)} · ${pct(sobreCusto(v, p.custo))} sobre o custo` : "sem preço";
  };
  const atualizaBotao = () => { const n = alterados().length; const b = el.querySelector("#pr-salvar"); b.disabled = !n; b.textContent = n ? `Salvar preços (${n})` : "Salvar preços"; };
  const desenhar = () => {
    const l = visiveis();
    el.querySelector("#pr-lista").innerHTML = l.map(p => `<div class="li"><div class="li-main"><b>${esc(p.nome)}</b><small>${esc([p.marca, p.aplicacao].filter(Boolean).join(" · ") || "—")} · custo ${brl(p.custo)} · atual ${brl(p.preco_venda)}</small><small data-info="${p.id}">${linhaInfo(p)}</small></div>
      <div class="li-side" style="width:120px"><input class="input" data-preco="${p.id}" inputmode="decimal" placeholder="${esc(vNum(p.preco_venda) || "0,00")}" value="${esc(R.novos[p.id] ?? "")}" aria-label="Novo preço de ${esc(p.nome)}"></div></div>`).join("")
      || `<div class="vazio">${S.pecas.length ? "Nenhuma peça neste filtro." : "Nenhuma peça cadastrada ainda."}</div>`;
    el.querySelectorAll("[data-preco]").forEach(i => i.addEventListener("input", () => {
      R.novos[i.dataset.preco] = i.value;
      el.querySelector(`[data-info="${i.dataset.preco}"]`).textContent = linhaInfo(pecaPorId(i.dataset.preco));
      atualizaBotao();
    }));
    atualizaBotao();
  };
  desenhar();
  el.querySelector("#pr-busca").addEventListener("input", e => { R.busca = e.target.value; desenhar(); });
  el.querySelector("#pr-acr").addEventListener("input", e => { R.acrescimo = e.target.value; });
  el.querySelector("#pr-aplicar").onclick = () => {
    const a = num(R.acrescimo); if (!(a > 0)) return toast("Informe a porcentagem sobre o custo.", true);
    let n = 0;
    for (const p of visiveis()) if (p.custo > 0) { R.novos[p.id] = vNum(r2(p.custo * (1 + a / 100))); n++; }
    desenhar(); toast(n ? `${n} preço(s) preenchido(s). Confira e salve.` : "Nenhuma peça da lista tem custo.", !n);
  };
  el.querySelector("#pr-salvar").onclick = async () => {
    const mud = alterados(); if (!mud.length) return;
    if (mud.some(([, v]) => num(v) < 0)) return toast("Preço não pode ser negativo.", true);
    const btn = el.querySelector("#pr-salvar"); btn.disabled = true;
    const ok = await gravarE(async () => {
      for (const [id, v] of mud) await B.atualizar("pecas", id, { preco_venda: r2(num(v)), atualizado_em: new Date().toISOString() });
    }, `${mud.length} preço(s) salvo(s).`);
    if (ok) { R.novos = {}; render(); } else atualizaBotao();
  };
};

// --- Clientes ---
function formCliente(c) {
  const novo = !c; c = c || { nome: "", telefone: "", moto: "", placa: "", observacao: "" };
  abrirModal(novo ? "Novo cliente" : "Editar cliente", `<form class="form" id="f-cli">
    <div class="field"><label>Nome *</label><input class="input" name="nome" required maxlength="120" value="${esc(c.nome)}"></div>
    <div class="row2"><div class="field"><label>Moto</label><input class="input" name="moto" value="${esc(c.moto)}"></div><div class="field"><label>Placa</label><input class="input" name="placa" value="${esc(c.placa)}"></div></div>
    <div class="field"><label>Observação</label><input class="input" name="observacao" value="${esc(c.observacao)}"></div>
    <div class="acoes"><button class="btn" type="button" data-fechar>Cancelar</button><button class="btn primary">Salvar</button></div></form>`, cc => {
    const f = cc.querySelector("#f-cli"); f.nome.focus();
    f.onsubmit = async e => {
      e.preventDefault();
      const d = { nome: f.nome.value.trim(), telefone: c.telefone || null, placa: f.placa.value.trim() || null, moto: f.moto.value.trim() || null, observacao: f.observacao.value.trim() || null };
      if (await gravarE(() => (novo ? B.inserir("clientes", d) : B.atualizar("clientes", c.id, d)), "Cliente salvo.")) { fecharModal(); render(); }
    };
  });
}
PAGINAS.clientes = el => {
  const resumo = new Map();
  for (const v of vendasValidas()) {
    const k = v.cliente_id || "nome:" + norm(v.cliente_nome);
    const r = resumo.get(k) || { n: 0, total: 0, ultima: "" };
    r.n++; r.total += totalVenda(v); if (v.data > r.ultima) r.ultima = v.data; resumo.set(k, r);
  }
  el.innerHTML = cab("Clientes", "Quem comprou e o que levou.", `<button class="btn primary" id="cl-novo" type="button">${ic("mais2", 17)} Novo cliente</button>`) + `
  <div class="filtros"><div class="field" style="flex:1"><label>Buscar</label><input class="input" id="cl-busca" placeholder="nome, moto, placa" value="${esc(UI.clientesBusca)}"></div></div>
  <div class="card"><div class="lista" id="cl-lista"></div></div>`;
  const desenhar = () => {
    const t = norm(UI.clientesBusca);
    const l = S.clientes.filter(c => !t || norm([c.nome, c.moto, c.telefone, c.placa].join(" ")).includes(t));
    el.querySelector("#cl-lista").innerHTML = l.map(c => { const r = resumo.get(c.id) || { n: 0, total: 0, ultima: "" };
      return `<button class="li" data-cli="${c.id}" type="button"><span class="ico aju">${esc(c.nome.slice(0, 1).toUpperCase())}</span><div class="li-main"><b>${esc(c.nome)}</b><small>${esc([c.moto, c.placa, c.telefone].filter(Boolean).join(" · ") || "—")}</small></div><div class="li-side"><b>${brl(r.total)}</b><small>${r.n} compra(s)${r.ultima ? " · " + fmtData(r.ultima) : ""}</small></div></button>`; }).join("")
      || `<div class="vazio">${S.clientes.length ? "Nenhum cliente encontrado." : "Os clientes entram aqui sozinhos na primeira saída de peças."}</div>`;
    el.querySelectorAll("[data-cli]").forEach(b => b.onclick = () => detalheCliente(S.clientes.find(c => c.id === b.dataset.cli)));
  };
  desenhar();
  el.querySelector("#cl-busca").addEventListener("input", e => { UI.clientesBusca = e.target.value; desenhar(); });
  el.querySelector("#cl-novo").onclick = () => formCliente(null);
};
function detalheCliente(c) {
  const vs = S.vendas.filter(v => v.cliente_id === c.id);
  const tot = vs.filter(v => !v.cancelada).reduce((s, v) => s + totalVenda(v), 0);
  abrirModal(c.nome, `<p class="muted" style="margin:0 0 12px">${esc([c.moto, c.placa, c.telefone].filter(Boolean).join(" · ") || "Sem dados de contato")}${c.observacao ? "<br>" + esc(c.observacao) : ""}</p>
    <div class="kpis" style="grid-template-columns:1fr 1fr"><div class="card kpi"><span>Compras</span><strong>${vs.filter(v => !v.cancelada).length}</strong></div><div class="card kpi"><span>Total gasto</span><strong>${brl(tot)}</strong></div></div>
    <div class="card"><div class="card-head"><h2>Histórico de compras</h2></div><div class="lista">${vs.map(liVenda).join("") || '<div class="vazio">Nenhuma compra ainda.</div>'}</div></div>
    <div class="acoes" style="margin-top:14px">${c.telefone ? `<a class="btn green" target="_blank" rel="noopener" href="${esc(linkZap(c.telefone, "Olá " + c.nome + "! Aqui é da JJ Motos."))}">${ic("zap", 17)} WhatsApp</a>` : ""}<button class="btn" id="c-ed" type="button">Editar cliente</button></div>`, cc => {
    cc.querySelector("#c-ed").onclick = () => formCliente(c);
    cc.querySelectorAll("[data-venda]").forEach(b => b.onclick = () => detalheVenda(S.vendas.find(v => v.id === b.dataset.venda)));
  });
}

// ---------- Usuários (só administrador) ----------
const nomePapel = p => (p === "admin" ? "Administrador" : "Usuário");
async function carregarUsuarios() {
  try { S.usuarios = await B.rpc("jj_listar_usuarios", {}); }
  catch (e) { S.usuarios = []; toast(e.message, true, 6000); }
}
PAGINAS.usuarios = el => {
  if (S.papel !== "admin") { el.innerHTML = cab("Usuários", "Só o administrador gerencia usuários.") + '<div class="card vazio">Sem permissão.</div>'; return; }
  el.innerHTML = cab("Usuários", "Quem pode entrar no app da oficina.", `<button class="btn primary" id="us-novo" type="button">${ic("mais2", 17)} Novo usuário</button>`) + `
    <div class="card"><div class="lista" id="us-lista"><div class="vazio">Carregando…</div></div></div>
    <p class="hint" style="margin:12px 2px 0">Administrador cria e muda usuários e senhas. Usuário só lança entradas, saídas e procuradas e vê os relatórios.</p>`;
  const desenhar = () => {
    const l = S.usuarios || [];
    el.querySelector("#us-lista").innerHTML = l.map(u => `<button class="li" data-us="${u.user_id}" type="button"><span class="ico ${u.papel === "admin" ? "sai" : "aju"}">${esc((u.nome || "?").slice(0, 1).toUpperCase())}</span>
      <div class="li-main"><b>${esc(u.nome)}</b><small>entra com: ${esc(u.email.endsWith("@" + DOMINIO) ? u.email.split("@")[0] : u.email)}</small></div>
      <div class="li-side"><span class="pill ${u.papel === "admin" ? "red" : "gray"}">${nomePapel(u.papel)}</span><small>${u.ultimo_acesso ? "último acesso " + fmtHora(u.ultimo_acesso) : "nunca entrou"}</small></div></button>`).join("")
      || '<div class="vazio">Nenhum usuário.</div>';
    el.querySelectorAll("[data-us]").forEach(b => b.onclick = () => formUsuario(S.usuarios.find(u => u.user_id === b.dataset.us)));
  };
  if (S.usuarios) desenhar();
  carregarUsuarios().then(() => { if (UI.pagina === "usuarios") desenhar(); });
  el.querySelector("#us-novo").onclick = () => formUsuario(null);
};
function formUsuario(u) {
  const novo = !u;
  const eu = u && u.email === sessaoEmail();
  abrirModal(novo ? "Novo usuário" : u.nome, `<form class="form" id="f-us">
    <div class="field"><label>Nome *</label><input class="input" name="nome" required maxlength="60" value="${esc(u ? u.nome : "")}" placeholder="ex.: Joãozinho"></div>
    ${novo ? `<div class="field"><label>Usuário para entrar *</label><input class="input" name="usuario" required autocapitalize="none" autocomplete="off" placeholder="ex.: joaozinho"><span class="hint">Sem acento e sem espaço. Também aceita um e-mail.</span></div>
      <div class="field"><label>Senha *</label><input class="input" name="senha" required minlength="6" autocomplete="new-password" placeholder="mínimo 6 caracteres"></div>`
      : `<p class="muted" style="margin:0">Entra com <b>${esc(u.email.endsWith("@" + DOMINIO) ? u.email.split("@")[0] : u.email)}</b>${eu ? " (é você)" : ""}</p>`}
    <div class="field"><label>Papel</label><select class="input" name="papel"><option value="usuario">Usuário: lança e consulta</option><option value="admin">Administrador: também gerencia usuários</option></select></div>
    <div class="acoes"><button class="btn" type="button" data-fechar>Cancelar</button><button class="btn primary" type="submit">${novo ? "Criar usuário" : "Salvar"}</button></div>
    ${novo ? "" : `<div class="card card-pad" style="margin-top:6px"><div class="field"><label>Nova senha</label><input class="input" name="nova" minlength="6" autocomplete="new-password" placeholder="mínimo 6 caracteres"></div>
      <button class="btn block" type="button" id="us-senha" style="margin-top:10px">${ic("chave", 17)} Trocar a senha</button></div>
      ${eu ? "" : `<button class="btn danger block" type="button" id="us-remover">Remover acesso</button>`}`}
  </form>`, c => {
    const f = c.querySelector("#f-us"); f.papel.value = u ? u.papel : "usuario"; f.nome.focus();
    f.onsubmit = async e => {
      e.preventDefault();
      const ok = await gravarE(() => (novo
        ? B.rpc("jj_criar_usuario", { p_usuario: f.usuario.value, p_senha: f.senha.value, p_nome: f.nome.value, p_papel: f.papel.value })
        : B.rpc("jj_alterar_usuario", { p_user: u.user_id, p_nome: f.nome.value, p_papel: f.papel.value })), novo ? "Usuário criado. Já pode entrar no app." : "Usuário salvo.");
      if (ok) { fecharModal(); await carregarUsuarios(); render(); }
    };
    if (novo) return;
    c.querySelector("#us-senha").onclick = async () => {
      if (f.nova.value.length < 6) return toast("A senha precisa ter pelo menos 6 caracteres.", true);
      if (await gravarE(() => B.rpc("jj_trocar_senha_usuario", { p_user: u.user_id, p_senha: f.nova.value }), "Senha trocada. Passe a nova senha para " + u.nome + ".")) fecharModal();
    };
    const rm = c.querySelector("#us-remover");
    if (rm) rm.onclick = async () => {
      const app = u.email.endsWith("@" + DOMINIO);
      if (!(await confirmar("Remover acesso", `<b>${esc(u.nome)}</b> não vai mais conseguir entrar no app.${app ? " A conta de login é apagada e não dá para desfazer; para voltar, crie de novo." : " A conta de e-mail continua existindo, só perde o acesso à oficina."} O que ele lançou continua nos relatórios.`, "Remover acesso", true))) return;
      if (await gravarE(() => B.rpc("jj_remover_usuario", { p_user: u.user_id }), "Acesso removido.")) { await carregarUsuarios(); render(); }
    };
  });
}
const sessaoEmail = () => (B === Local ? "teste@jjmotos.app" : sessao && sessao.email);
// ---------- Relatórios ----------
const RELS = [
  { id: "reposicao", nome: "Reposição", desc: "Peças no estoque mínimo ou abaixo, com quanto comprar.", ic: "entrada" },
  { id: "estoque", nome: "Estoque atual", desc: "Tudo o que tem, com custo e valor parado.", ic: "caixa" },
  { id: "faltas", nome: "Faltas", desc: "Peças zeradas no estoque.", ic: "procura" },
  { id: "lucro", nome: "Lucro", desc: "Vendas, custo e lucro por período e por peça.", ic: "painel", periodo: true },
  { id: "clientes", nome: "Saídas por cliente", desc: "Cada cliente e o que comprou.", ic: "cliente", periodo: true },
  { id: "procuradas", nome: "Peças procuradas", desc: "O que pediram e não tinha, para comprar.", ic: "procura", periodo: true },
  { id: "movimentacoes", nome: "Entradas e saídas", desc: "Todas as movimentações de peças.", ic: "saida", periodo: true },
];
function periodo() {
  const R = UI.rel, d = new Date(), y = d.getFullYear(), m = d.getMonth();
  const f = (a, b) => [isoLocal(a), isoLocal(b)];
  switch (R.periodo) {
    case "hoje": return [hoje(), hoje()];
    case "mes": return f(new Date(y, m, 1), new Date(y, m + 1, 0));
    case "mespassado": return f(new Date(y, m - 1, 1), new Date(y, m, 0));
    case "30": return f(new Date(y, m, d.getDate() - 29), d);
    case "ano": return f(new Date(y, 0, 1), new Date(y, 11, 31));
    case "tudo": return ["0000-01-01", "9999-12-31"];
    default: return [R.de || "0000-01-01", R.ate || "9999-12-31"];
  }
}
const noPeriodo = (data, [a, b]) => data >= a && data <= b;
const txtPeriodo = ([a, b]) => (a === "0000-01-01" && b === "9999-12-31" ? "Todo o período" : `${a === "0000-01-01" ? "início" : fmtData(a)} a ${b === "9999-12-31" ? "hoje" : fmtData(b)}`);

// cada relatório devolve { titulo, sub, resumo:[[rótulo, valor]], tabelas:[{ titulo, cols:[[nome, tipo]], linhas, rodape }] }
// tipos: t texto, q quantidade, r reais, d data, s situação, p porcentagem
const GERAR = {
  reposicao() {
    const l = ativas().filter(precisaRepor).sort((a, b) => a.estoque - b.estoque || a.nome.localeCompare(b.nome));
    const tot = l.reduce((s, p) => s + sugestao(p) * p.custo, 0);
    const proc = S.procuradas.filter(p => p.status === "pendente");
    return { titulo: "Reposição de estoque", sub: "Peças que chegaram no estoque mínimo. Sugestão: comprar até o dobro do mínimo.",
      resumo: [["Peças para repor", l.length], ["Zeradas", l.filter(p => p.estoque <= 0).length], ["Custo estimado", brl(tot)], ["Procuradas pendentes", proc.length]],
      tabelas: [{ titulo: "Peças para repor", cols: [["Peça", "t"], ["Marca", "t"], ["Moto", "t"], ["Estoque", "q"], ["Mínimo", "q"], ["Comprar", "q"], ["Custo un.", "r"], ["Custo estimado", "r"]],
        linhas: l.map(p => [p.nome, p.marca, p.aplicacao, p.estoque, p.estoque_minimo, sugestao(p), p.custo, sugestao(p) * p.custo]),
        rodape: ["Total", "", "", "", "", "", "", tot] },
      proc.length ? { titulo: "Também procuradas pelos clientes (não cadastradas ou sem estoque)", cols: [["Peça", "t"], ["Moto", "t"], ["Vezes", "q"], ["Qtd. pedida", "q"]],
        linhas: proc.sort((a, b) => b.vezes - a.vezes).map(p => [p.descricao, p.aplicacao, p.vezes, p.quantidade]) } : null].filter(Boolean) };
  },
  estoque() {
    const l = ativas().slice().sort((a, b) => a.nome.localeCompare(b.nome));
    const vc = l.reduce((s, p) => s + Math.max(p.estoque, 0) * p.custo, 0), vv = l.reduce((s, p) => s + Math.max(p.estoque, 0) * p.preco_venda, 0);
    return { titulo: "Estoque atual", sub: "Posição de " + new Date().toLocaleString("pt-BR"),
      resumo: [["Itens cadastrados", l.length], ["Unidades", qt(l.reduce((s, p) => s + Math.max(p.estoque, 0), 0))], ["Valor de custo", brl(vc)], ["Valor de venda", brl(vv)], ["Lucro do estoque", brl(vv - vc)], ["Repor / zeradas", l.filter(precisaRepor).length + " / " + l.filter(zerada).length]],
      tabelas: [{ cols: [["Peça", "t"], ["Marca", "t"], ["Moto", "t"], ["Estoque", "q"], ["Mínimo", "q"], ["Custo", "r"], ["Venda", "r"], ["Valor custo", "r"], ["Situação", "s"]],
        linhas: l.map(p => [p.nome, p.marca, p.aplicacao, p.estoque, p.estoque_minimo, p.custo, p.preco_venda, Math.max(p.estoque, 0) * p.custo, p.estoque <= 0 ? "Zerada" : precisaRepor(p) ? "Repor" : "OK"]),
        rodape: ["Total", "", "", l.reduce((s, p) => s + Math.max(p.estoque, 0), 0), "", "", "", vc, ""] }] };
  },
  faltas() {
    const l = ativas().filter(zerada).sort((a, b) => a.nome.localeCompare(b.nome));
    const ult = (id, tipo) => (S.movimentos.find(m => m.peca_id === id && m.tipo === tipo) || {}).data;
    const vendeu = id => S.movimentos.filter(m => m.peca_id === id && m.tipo === "saida" && m.data >= isoLocal(new Date(Date.now() - 90 * 864e5))).reduce((s, m) => s + m.quantidade, 0);
    return { titulo: "Faltas no estoque", sub: "Peças cadastradas que estão zeradas.",
      resumo: [["Peças zeradas", l.length], ["Com estoque mínimo definido", l.filter(p => p.estoque_minimo > 0).length]],
      tabelas: [{ cols: [["Peça", "t"], ["Marca", "t"], ["Moto", "t"], ["Estoque", "q"], ["Mínimo", "q"], ["Vendidas 90 dias", "q"], ["Última entrada", "d"], ["Última saída", "d"], ["Comprar", "q"]],
        linhas: l.map(p => [p.nome, p.marca, p.aplicacao, p.estoque, p.estoque_minimo, vendeu(p.id), ult(p.id, "entrada"), ult(p.id, "saida"), sugestao(p)]) }] };
  },
  lucro() {
    const per = periodo();
    const vs = vendasValidas().filter(v => noPeriodo(v.data, per));
    const sum = f => vs.reduce((s, v) => s + f(v), 0);
    const fat = sum(totalVenda), luc = sum(lucroVenda);
    const dias = (new Date(per[1]) - new Date(per[0])) / 864e5;
    const porMes = !(dias <= 62);
    const g = new Map();
    for (const v of vs) { const k = porMes ? v.data.slice(0, 7) : v.data; const r = g.get(k) || [0, 0, 0, 0, 0, 0]; r[0]++; r[1] += Number(v.total_pecas); r[2] += Number(v.custo_pecas); r[3] += Number(v.mao_de_obra); r[4] += Number(v.desconto); r[5] += lucroVenda(v); g.set(k, r); }
    const pp = new Map();
    for (const v of vs) for (const i of v.itens || []) { const r = pp.get(i.peca_nome) || [0, 0, 0]; r[0] += Number(i.quantidade); r[1] += i.quantidade * i.preco_unit; r[2] += i.quantidade * i.custo_unit; pp.set(i.peca_nome, r); }
    const rotulo = k => (porMes ? new Date(k + "-02").toLocaleString("pt-BR", { month: "long", year: "numeric" }) : fmtData(k));
    return { titulo: "Relatório de lucro", sub: txtPeriodo(per),
      resumo: [["Vendas", vs.length], ["Faturamento", brl(fat)], ["Custo das peças", brl(sum(v => v.custo_pecas))], ["Mão de obra", brl(sum(v => v.mao_de_obra))], ["Lucro", brl(luc)], ["Margem", pct(fat ? luc / fat : NaN)]],
      tabelas: [
        { titulo: porMes ? "Por mês" : "Por dia", cols: [[porMes ? "Mês" : "Dia", "t"], ["Vendas", "q"], ["Peças vendidas", "r"], ["Custo peças", "r"], ["Mão de obra", "r"], ["Descontos", "r"], ["Lucro", "r"]],
          linhas: [...g.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([k, r]) => [rotulo(k), ...r]),
          rodape: ["Total", vs.length, sum(v => v.total_pecas), sum(v => v.custo_pecas), sum(v => v.mao_de_obra), sum(v => v.desconto), luc] },
        { titulo: "Por peça (mais lucrativas primeiro)", cols: [["Peça", "t"], ["Qtd.", "q"], ["Vendido", "r"], ["Custo", "r"], ["Lucro", "r"], ["Margem", "p"]],
          linhas: [...pp.entries()].map(([k, r]) => [k, r[0], r[1], r[2], r[1] - r[2], r[1] ? (r[1] - r[2]) / r[1] : NaN]).sort((a, b) => b[4] - a[4]) }] };
  },
  clientes() {
    const per = periodo();
    const vs = vendasValidas().filter(v => noPeriodo(v.data, per) && (!UI.rel.cliente || norm(v.cliente_nome) === norm(UI.rel.cliente)))
      .sort((a, b) => a.cliente_nome.localeCompare(b.cliente_nome) || a.data.localeCompare(b.data));
    const linhas = []; let atual = null, sub = 0, n = 0;
    const fechar = () => { if (atual !== null) linhas.push(["", "", "Subtotal de " + atual, "", sub, "*"]); };
    for (const v of vs) {
      if (v.cliente_nome !== atual) { fechar(); atual = v.cliente_nome; sub = 0; n++; }
      sub += totalVenda(v);
      linhas.push([v.cliente_nome, v.data, (v.itens || []).map(i => qt(i.quantidade) + "× " + i.peca_nome).join(", ") + (v.mao_de_obra ? " + mão de obra " + brl(v.mao_de_obra) : ""), v.numero, totalVenda(v)]);
    }
    fechar();
    return { titulo: "Saídas por cliente", sub: txtPeriodo(per) + (UI.rel.cliente ? " · " + UI.rel.cliente : ""),
      resumo: [["Clientes", n], ["Vendas", vs.length], ["Total", brl(vs.reduce((s, v) => s + totalVenda(v), 0))]],
      tabelas: [{ cols: [["Cliente", "t"], ["Data", "d"], ["Peças compradas", "t"], ["Nº", "t"], ["Total", "r"]], linhas,
        rodape: ["Total", "", "", "", vs.reduce((s, v) => s + totalVenda(v), 0)] }] };
  },
  procuradas() {
    const per = periodo();
    const l = S.procuradas.filter(p => (UI.rel.status === "todas" || p.status === UI.rel.status) && (noPeriodo(p.ultima_procura, per) || noPeriodo(p.data, per)))
      .sort((a, b) => b.vezes - a.vezes || a.descricao.localeCompare(b.descricao));
    return { titulo: "Peças procuradas", sub: txtPeriodo(per) + " · " + ({ pendente: "pendentes", comprada: "compradas", descartada: "descartadas", todas: "todas" }[UI.rel.status]),
      resumo: [["Peças", l.length], ["Procuras", l.reduce((s, p) => s + p.vezes, 0)], ["Unidades pedidas", qt(l.reduce((s, p) => s + Number(p.quantidade), 0))]],
      tabelas: [{ cols: [["Peça", "t"], ["Moto", "t"], ["Vezes", "q"], ["Qtd.", "q"], ["Cliente", "t"], ["Primeira", "d"], ["Última", "d"], ["Situação", "s"]],
        linhas: l.map(p => [p.descricao, p.aplicacao, p.vezes, p.quantidade, p.cliente, p.data, p.ultima_procura, { pendente: "Pendente", comprada: "Comprada", descartada: "Descartada" }[p.status]]) }] };
  },
  movimentacoes() {
    const per = periodo();
    const l = S.movimentos.filter(m => noPeriodo(m.data, per) && (!UI.rel.tipoMov || m.tipo === UI.rel.tipoMov));
    const soma = t => l.filter(m => m.tipo === t).reduce((s, m) => s + m.quantidade, 0);
    return { titulo: "Entradas e saídas de peças", sub: txtPeriodo(per),
      resumo: [["Lançamentos", l.length], ["Unidades que entraram", qt(soma("entrada"))], ["Unidades que saíram", qt(soma("saida"))], ["Compras (custo)", brl(l.filter(m => m.tipo === "entrada").reduce((s, m) => s + m.quantidade * m.custo_unit, 0))]],
      tabelas: [{ cols: [["Data", "d"], ["Tipo", "s"], ["Peça", "t"], ["Qtd.", "q"], ["Saldo após", "q"], ["Valor un.", "r"], ["Cliente / fornecedor", "t"], ["Lançado por", "t"]],
        linhas: l.map(m => [m.data, tipoMov[m.tipo][2], m.peca_nome, m.quantidade, m.saldo_depois, m.tipo === "saida" ? m.preco_unit : m.custo_unit, m.tipo === "saida" ? m.cliente_nome : m.tipo === "entrada" ? m.fornecedor : m.observacao, String(m.usuario || "").split("@")[0]]) }] };
  },
};
const corSit = { OK: "green", Repor: "amber", Zerada: "red", Pendente: "amber", Comprada: "green", Descartada: "gray", Entrada: "green", "Saída": "red", Ajuste: "blue" };
function celula(v, tipo) {
  if (v == null || v === "" || (typeof v === "number" && isNaN(v))) return "";
  switch (tipo) {
    case "q": return qt(v); case "r": return brl(v); case "d": return fmtData(v); case "p": return pct(v);
    case "s": return `<span class="pill ${corSit[v] || "gray"}">${esc(v)}</span>`;
    default: return esc(v);
  }
}
// no celular cada linha vira um cartão: a coluna principal é o título e as outras levam o próprio nome (data-l)
function htmlTabela(t) {
  const n = tp => ["q", "r", "p"].includes(tp);
  const tit = Math.max(0, t.cols.findIndex(([c]) => c === "Peça"));
  const td = (i, html, rotulo = true) => `<td class="${n(t.cols[i][1]) ? "n" : ""}${i === tit ? " tit" : ""}${t.cols[i][0] === "Peças compradas" ? " larga" : ""}"${rotulo && i !== tit ? ` data-l="${esc(t.cols[i][0])}"` : ""}>${html}</td>`;
  return `${t.titulo ? `<div class="card-head"><h2>${esc(t.titulo)}</h2><small>${t.linhas.length} linha(s)</small></div>` : ""}<div class="tabela-wrap"><table class="tab cartoes"><thead><tr>${t.cols.map(([c, tp]) => `<th class="${n(tp) ? "n" : ""}">${esc(c)}</th>`).join("")}</tr></thead><tbody>
    ${t.linhas.map(l => { const subt = l[5] === "*"; return `<tr${subt ? ' style="background:var(--surface-2);font-weight:700"' : ""}>${t.cols.map(([, tp], i) => td(i, subt && i === 4 ? brl(l[4]) : subt && i === 2 ? esc(l[2]) : subt ? "" : celula(l[i], tp), !subt)).join("")}</tr>`; }).join("") || `<tr><td colspan="${t.cols.length}" class="vazio">Nada para mostrar.</td></tr>`}
    </tbody>${t.rodape && t.linhas.length ? `<tfoot><tr>${t.rodape.map((v, i) => td(i, typeof v === "number" ? celula(v, t.cols[i][1]) : esc(v))).join("")}</tr></tfoot>` : ""}</table></div>`;
}
// PDF de verdade (arquivo), com jsPDF carregado só quando pedir
const carregarScript = src => new Promise((ok, erro) => {
  if (document.querySelector(`script[src="${src}"]`)) return ok();
  const s = document.createElement("script"); s.src = src; s.onload = ok;
  s.onerror = () => { s.remove(); erro(new Error("Para gerar o arquivo precisa de internet.")); };
  document.head.appendChild(s);
});
let logoPDF = null;
async function logoJpeg() {
  if (logoPDF) return logoPDF;
  const img = new Image(); img.src = "logo-jj-motos-960.webp"; await img.decode();
  const c = document.createElement("canvas"); c.width = img.naturalWidth; c.height = img.naturalHeight;
  c.getContext("2d").drawImage(img, 0, 0);
  return (logoPDF = c.toDataURL("image/jpeg", 0.85));
}
// texto simples para o PDF (a fonte padrão não tem alguns símbolos)
const txtPDF = v => String(v ?? "").replace(/\u00a0|\u202f/g, " ").replace(/[—–−]/g, "-");
function textoCelula(v, tipo) {
  if (v == null || v === "" || (typeof v === "number" && isNaN(v))) return "";
  return txtPDF({ q: qt, r: brl, d: fmtData, p: pct }[tipo] ? { q: qt, r: brl, d: fmtData, p: pct }[tipo](v) : v);
}
async function baixarPDF(r) {
  await carregarScript("https://cdn.jsdelivr.net/npm/jspdf@2.5.2/dist/jspdf.umd.min.js");
  await carregarScript("https://cdn.jsdelivr.net/npm/jspdf-autotable@3.8.4/dist/jspdf.plugin.autotable.min.js");
  const largo = r.tabelas.some(t => t.cols.length > 6);
  const doc = new window.jspdf.jsPDF({ orientation: largo ? "landscape" : "portrait", unit: "mm", format: "a4" });
  const W = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight(), M = 12;
  try { doc.addImage(await logoJpeg(), "JPEG", M, 9, 36, 24); } catch {}
  doc.setFont("helvetica", "bold"); doc.setFontSize(15); doc.setTextColor(15, 23, 42);
  doc.text(txtPDF(r.titulo), M + 41, 17);
  doc.setFont("helvetica", "normal"); doc.setFontSize(9); doc.setTextColor(71, 85, 105);
  doc.text(txtPDF(r.sub), M + 41, 23, { maxWidth: W - M * 2 - 41 });
  doc.text("Emitido em " + txtPDF(new Date().toLocaleString("pt-BR")), M + 41, 29);
  doc.setDrawColor(225, 20, 20); doc.setLineWidth(0.8); doc.line(M, 36, W - M, 36);
  const base = { theme: "grid", margin: { left: M, right: M, bottom: 14 }, styles: { font: "helvetica", fontSize: 8.5, cellPadding: 1.6, textColor: [15, 23, 42], lineColor: [226, 232, 240], lineWidth: 0.2 },
    headStyles: { fillColor: [241, 245, 249], textColor: [71, 85, 105], fontStyle: "bold" }, footStyles: { fillColor: [241, 245, 249], textColor: [15, 23, 42], fontStyle: "bold" } };
  doc.autoTable(Object.assign({}, base, { startY: 40, head: [r.resumo.map(x => txtPDF(x[0]).toUpperCase())], body: [r.resumo.map(x => txtPDF(x[1]))],
    bodyStyles: { fontStyle: "bold", fontSize: 10.5 } }));
  for (const t of r.tabelas) {
    let y = doc.lastAutoTable.finalY + 7;
    if (y > H - 30) { doc.addPage(); y = 16; }
    if (t.titulo) { doc.setFont("helvetica", "bold"); doc.setFontSize(10.5); doc.setTextColor(15, 23, 42); doc.text(txtPDF(t.titulo), M, y); y += 3; }
    const numCol = t.cols.map(c => ["q", "r", "p"].includes(c[1]));
    const colStyles = {}; numCol.forEach((n, i) => { if (n) colStyles[i] = { halign: "right" }; });
    const corpo = t.linhas.map(l => l[5] === "*" ? t.cols.map((c, i) => (i === 2 ? txtPDF(l[2]) : i === 4 ? textoCelula(l[4], "r") : "")) : t.cols.map((c, i) => textoCelula(l[i], c[1])));
    doc.autoTable(Object.assign({}, base, { startY: y, head: [t.cols.map(c => txtPDF(c[0]))], body: corpo.length ? corpo : [[{ content: "Nada para mostrar.", colSpan: t.cols.length }]],
      foot: t.rodape && t.linhas.length ? [t.rodape.map((v, i) => (typeof v === "number" ? textoCelula(v, t.cols[i][1]) : txtPDF(v)))] : undefined,
      showFoot: "lastPage", columnStyles: colStyles,
      headStyles: Object.assign({}, base.headStyles, { halign: "left" }),
      didParseCell: d => {
        if (numCol[d.column.index] && d.section !== "body") d.cell.styles.halign = "right";
        if (d.section === "body" && t.linhas[d.row.index] && t.linhas[d.row.index][5] === "*") { d.cell.styles.fontStyle = "bold"; d.cell.styles.fillColor = [248, 250, 252]; }
      } }));
  }
  const n = doc.getNumberOfPages();
  for (let i = 1; i <= n; i++) {
    doc.setPage(i); doc.setFont("helvetica", "normal"); doc.setFontSize(8); doc.setTextColor(148, 163, 184);
    doc.text("JJ Motos - Jeferson e Joãozinho", M, H - 7);
    doc.text(`Página ${i} de ${n}`, W - M, H - 7, { align: "right" });
  }
  if (r.arquivo) doc.setProperties({ title: r.arquivo });
  doc.save(r.arquivo ? r.arquivo + ".pdf" : `jj-motos-${norm(r.titulo).replace(/[^a-z0-9]+/g, "-")}-${hoje()}.pdf`);
}
function baixarArquivo(blob, nome) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = nome;
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}
// Cotação em Excel: a coluna amarela é a do preço; os totais são fórmulas
// logo inteira no meio de uma faixa com as cores dela, para preencher o canto do cabeçalho sem sobra branca
async function logoFaixa(larg, alt) {
  const img = new Image(); img.src = "logo-jj-motos-960.webp"; await img.decode();
  const W = img.naturalWidth, H = img.naturalHeight, w = Math.round(alt * W / H), lado = Math.ceil((larg - w) / 2), tira = Math.round(W * .07);
  const c = document.createElement("canvas"); c.width = larg; c.height = alt;
  const x = c.getContext("2d"); x.imageSmoothingQuality = "high";
  // cada lado é a borda da própria logo, espelhada e esticada: a emenda não aparece
  x.save(); x.translate(lado + 1, 0); x.scale(-1, 1); x.drawImage(img, 0, 0, tira, H, 0, 0, lado + 1, alt); x.restore();
  x.save(); x.translate(larg, 0); x.scale(-1, 1); x.drawImage(img, W - tira, 0, tira, H, 0, 0, lado + 1, alt); x.restore();
  x.drawImage(img, lado, 0, w, alt);
  return c.toDataURL("image/jpeg", .9);
}
async function baixarExcelCotacao(itens, observacao) {
  await carregarScript("https://cdn.jsdelivr.net/npm/exceljs@4.4.0/dist/exceljs.min.js");
  const wb = new window.ExcelJS.Workbook(); wb.creator = "JJ Motos"; wb.calcProperties.fullCalcOnLoad = true;
  const TOPO = observacao ? 5 : 4, ult = TOPO + itens.length, fim = ult + 1;
  const ws = wb.addWorksheet("Cotação", { views: [{ state: "frozen", ySplit: TOPO, showGridLines: false }],
    pageSetup: { paperSize: 9, orientation: "portrait", fitToPage: true, fitToWidth: 1, fitToHeight: 0, printTitlesRow: `${TOPO}:${TOPO}`, margins: { left: .4, right: .4, top: .5, bottom: .5, header: .2, footer: .2 } } });
  ws.columns = [{ width: 34 }, { width: 37 }, { width: 19 }, { width: 7 }, { width: 15 }, { width: 14 }];
  [27, 19, 28].forEach((h, k) => { ws.getRow(k + 1).height = h; });
  try { ws.mergeCells("A1:A3"); ws.addImage(wb.addImage({ base64: await logoFaixa(980, 391), extension: "jpeg" }), { tl: { col: 0, row: 0 }, br: { col: 1, row: 3 }, editAs: "oneCell" }); } catch {}
  const cor = c => ({ type: "pattern", pattern: "solid", fgColor: { argb: c } }), fio = { style: "thin", color: { argb: "FFCBD5E1" } }, borda = { top: fio, left: fio, bottom: fio, right: fio };
  const texto = (cel, v, fonte) => { const c = ws.getCell(cel); c.value = v; c.font = Object.assign({ name: "Arial", size: 10 }, fonte); return c; };
  const amarelo = cor("FFFFF9C4"), meio = { vertical: "middle" };
  texto("B1", "Cotação de preços", { size: 16, bold: true }).alignment = meio;
  texto("B2", "Data: " + fmtData(hoje())).alignment = meio;
  texto("B3", "Preencha só as colunas amarelas. O total é calculado sozinho.", { size: 9, color: { argb: "FF475569" } }).alignment = { vertical: "top", wrapText: true };
  texto("C2", "Fornecedor:", { bold: true }).alignment = { vertical: "bottom" };
  ws.mergeCells("C3:F3"); const forn = ws.getCell("C3"); forn.fill = amarelo; forn.border = borda; forn.font = { name: "Arial", size: 11, bold: true }; forn.alignment = meio;
  if (observacao) { ws.mergeCells("A4:F4"); texto("A4", "Obs.: " + observacao).alignment = { wrapText: true, vertical: "middle" }; ws.getRow(4).height = 5 + 14 * Math.ceil(observacao.length / 110 + .2); }
  ["Peça", "Modelo da moto", "Marca", "Qtd", "Preço un. (R$)", "Total (R$)"].forEach((t, i) => {
    const c = ws.getCell(TOPO, i + 1); c.value = t; c.font = { name: "Arial", size: 10, bold: true, color: { argb: "FFFFFFFF" } }; c.fill = cor("FFB91C1C"); c.border = borda;
    c.alignment = { horizontal: i > 2 ? "center" : "left", vertical: "middle" };
  });
  ws.getRow(TOPO).height = 20;
  itens.forEach((i, k) => {
    const n = TOPO + 1 + k;
    [nomeItem(i), motoItem(i), null, num(i.quantidade), null, { formula: `IF(E${n}="","",D${n}*E${n})`, result: "" }].forEach((v, c) => {
      const cel = ws.getCell(n, c + 1); cel.value = v; cel.font = { name: "Arial", size: 10 }; cel.border = borda;
      cel.alignment = { vertical: "middle", horizontal: c === 3 ? "center" : c > 3 ? "right" : "left", wrapText: c < 3 };
      if (c > 3) cel.numFmt = "#,##0.00";
    });
    ws.getCell(n, 3).fill = amarelo;
    const p = ws.getCell(n, 5); p.fill = amarelo;
    p.dataValidation = { type: "decimal", operator: "greaterThanOrEqual", formulae: [0], allowBlank: true, showErrorMessage: true, errorTitle: "Preço", error: "Digite só o número, por exemplo 12,50." };
  });
  ws.mergeCells(`A${fim}:E${fim}`);
  for (let c = 1; c <= 6; c++) { ws.getCell(fim, c).border = borda; ws.getCell(fim, c).fill = cor("FFF1F5F9"); }
  texto(`A${fim}`, "Total da cotação", { bold: true }).alignment = { horizontal: "right" };
  const tot = texto(`F${fim}`, { formula: `SUM(F${TOPO + 1}:F${ult})`, result: 0 }, { bold: true }); tot.numFmt = "#,##0.00";
  baixarArquivo(new Blob([await wb.xlsx.writeBuffer()], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }), "COTAÇÃO DE PREÇO.xlsx");
}
// Lê a cotação preenchida. Acha as colunas pelo título, então pode ter linha a mais, ordem trocada ou coluna movida.
async function lerExcelCotacao(arquivo) {
  await carregarScript("https://cdn.jsdelivr.net/npm/exceljs@4.4.0/dist/exceljs.min.js");
  const wb = new window.ExcelJS.Workbook();
  try { await wb.xlsx.load(await arquivo.arrayBuffer()); }
  catch { throw new Error("não consegui abrir esse arquivo. Escolha a planilha da cotação, no formato .xlsx."); }
  const val = c => { let v = c.value; if (v && typeof v === "object") v = v.richText ? v.richText.map(x => x.text).join("") : v.result ?? v.text ?? ""; return typeof v === "number" ? v : String(v ?? "").trim(); };
  for (const ws of wb.worksheets) {
    let col = null, fornecedor = "", colForn = 0; const linhas = [];
    ws.eachRow({ includeEmpty: true }, row => {
      const cels = []; row.eachCell({ includeEmpty: true }, (c, n) => { cels[n] = val(c); });
      if (!col) {
        const acha = t => cels.findIndex(x => x != null && norm(x).startsWith(t));
        const f = acha("fornecedor");
        if (colForn && !fornecedor) fornecedor = String(cels[colForn] || "").toUpperCase();
        colForn = 0; if (f > 0) { fornecedor = String(cels.slice(f + 1).find(x => x) || "").toUpperCase(); colForn = f; }
        const c = { nome: acha("peca"), marca: acha("marca"), moto: acha("modelo"), qtd: acha("qtd"), preco: acha("preco") };
        if (c.nome > 0 && c.preco > 0) col = c;
        return;
      }
      const nome = String(cels[col.nome] ?? "").trim(); if (!nome || norm(nome).startsWith("total da cotacao")) return;
      linhas.push({ nome, marca: String(cels[col.marca] ?? "").trim().toUpperCase(), moto: String(cels[col.moto] ?? ""), quantidade: num(cels[col.qtd]), preco: r2(num(cels[col.preco])) });
    });
    if (col && linhas.length) return { fornecedor, linhas };
  }
  throw new Error("não achei as colunas Peça e Preço nesse arquivo. Use a planilha baixada pelo botão Baixar Excel.");
}
async function pedidoPeloExcel(arquivo) {
  const { fornecedor, linhas } = await lerExcelCotacao(arquivo);
  // cada linha procura primeiro na cotação e depois no cadastro, por nome + moto; sem achar, só pelo nome se ele for único
  const cand = [...COT.itens, ...ativas().filter(p => !COT.itens.some(i => i.peca_id === p.id)).map(p => ({ peca_id: p.id, nome: p.nome }))];
  const usados = new Set();
  const achar = l => {
    const livres = cand.filter(i => !usados.has(i)), so = livres.filter(i => norm(nomeItem(i)) === norm(l.nome));
    const daMoto = so.filter(i => norm(motoItem(i)) === norm(l.moto));
    return daMoto.find(i => norm(marcaItem(i)) === norm(l.marca)) || daMoto[0] || (so.length === 1 ? so[0] : null);
  };
  const com = [], sem = [], mudou = [], foraCad = [], outraMarca = [];
  for (const l of linhas) {
    const i = achar(l); if (i) usados.add(i);
    if (!(l.preco > 0)) { sem.push(l.nome); continue; }
    const cotada = i && COT.itens.includes(i) ? num(i.quantidade) : 0, q = l.quantidade > 0 ? l.quantidade : cotada || 1;
    if (cotada && cotada !== q) mudou.push(`${l.nome}: ${qt(cotada)} → ${qt(q)}`);
    if (!i || !i.peca_id) foraCad.push(l.nome);
    else if (l.marca && norm(l.marca) !== norm(pecaPorId(i.peca_id)?.marca)) outraMarca.push(`${l.nome}: ${pecaPorId(i.peca_id)?.marca || "sem marca"} → ${l.marca}`);
    com.push({ peca_id: i ? i.peca_id : null, nome: i ? i.nome : l.nome.toUpperCase(), detalhe: i ? i.detalhe || "" : l.moto, quantidade: vNum(q), custo: vNum(l.preco), ...(l.marca ? { marca: l.marca } : {}) });
  }
  if (!com.length) return toast("Nenhuma peça da planilha tem preço. Confira se a coluna de preço foi preenchida e salva.", true, 7000);
  const total = r2(com.reduce((s, i) => s + num(i.quantidade) * num(i.custo), 0)), li = a => a.map(esc).join(", ");
  const antes = PED.fornecedor.trim(), outras = PED.itens.filter(x => !com.some(i => mesmoItem(i, x))).length;
  const txt = [`<b>${com.length} peça(s) com preço</b>${fornecedor ? `, do fornecedor <b>${esc(fornecedor)}</b>` : ""}. Total: <b>${brl(total)}</b>.`,
    sem.length && `<b>Sem preço, não entram agora:</b> ${li(sem)}.`,
    mudou.length && `<b>Quantidade diferente da cotação</b> (vale a da planilha): ${li(mudou)}.`,
    outraMarca.length && `<b>Marca diferente do cadastro:</b> ${li(outraMarca)}.`,
    foraCad.length && `<b>Não cadastradas:</b> ${li(foraCad)}.`,
    outras && `O pedido já tem mais ${outras} peça(s), que continuam nele.`,
    fornecedor && antes && norm(antes) !== norm(fornecedor) && `O fornecedor do pedido muda de ${esc(antes)} para ${esc(fornecedor)}.`].filter(Boolean).join("<br><br>");
  if (!(await confirmar("Preços da planilha", txt, "Pôr no pedido"))) return;
  for (const i of com) { const ja = PED.itens.find(x => mesmoItem(i, x)); if (ja) Object.assign(ja, { quantidade: i.quantidade, custo: i.custo }, !ja.peca_id && i.detalhe ? { detalhe: i.detalhe } : null, i.marca ? { marca: i.marca } : null); else PED.itens.push(i); }
  if (fornecedor) PED.fornecedor = fornecedor;
  salvarPedido(); UI.pedidoAba = "pedido"; render(); window.scrollTo(0, 0);
  toast(`${com.length} peça(s) com preço no pedido. Confira a marca.`);
}
function baixarCSV(r) {
  const cel = (v, tp) => {
    if (v == null || (typeof v === "number" && isNaN(v))) return "";
    if (typeof v === "number" && ["q", "r", "p"].includes(tp)) return String(r2(tp === "p" ? v * 100 : v)).replace(".", ",");
    if (tp === "d") return fmtData(v);
    const s = String(v); return /[;"\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  };
  const out = [r.titulo, r.sub, ""];
  r.resumo.forEach(([a, b]) => out.push(a + ";" + b));
  for (const t of r.tabelas) {
    out.push("");
    if (t.titulo) out.push(t.titulo);
    out.push(t.cols.map(c => c[0]).join(";"));
    t.linhas.forEach(l => out.push(t.cols.map((c, i) => cel(l[i], c[1])).join(";")));
    if (t.rodape) out.push(t.rodape.map((v, i) => cel(v, t.cols[i][1])).join(";"));
  }
  const blob = new Blob(["﻿" + out.join("\r\n")], { type: "text/csv;charset=utf-8" });
  baixarArquivo(blob, `jj-motos-${norm(r.titulo).replace(/[^a-z0-9]+/g, "-")}-${hoje()}.csv`);
}

PAGINAS.relatorios = el => {
  const R = UI.rel;
  const def = RELS.find(x => x.id === R.tipo) || RELS[0];
  const r = GERAR[def.id]();
  el.innerHTML = cab("Relatórios", "Escolha o relatório. Dá para imprimir, salvar em PDF ou baixar para o Excel.",
    `<button class="btn" id="r-csv" type="button">${ic("excel", 17)} Baixar Excel</button><button class="btn" id="r-baixar-pdf" type="button">${ic("pdf", 17)} Baixar PDF</button><button class="btn primary" id="r-pdf" type="button">${ic("imprimir", 17)} Imprimir</button>`) + `
  <div class="rel-menu">${RELS.map(x => `<button class="card rel-op" data-r="${x.id}" aria-pressed="${x.id === def.id}" type="button"><span class="ico ${x.id === def.id ? "sai" : "aju"}">${ic(x.ic, 17)}</span><span><b>${x.nome}</b><small>${x.desc}</small></span></button>`).join("")}</div>
  ${def.periodo ? `<div class="filtros card card-pad">
    <div class="field"><label>Período</label><select class="input" id="r-per">${[["hoje", "Hoje"], ["mes", "Este mês"], ["mespassado", "Mês passado"], ["30", "Últimos 30 dias"], ["ano", "Este ano"], ["tudo", "Tudo"], ["livre", "Escolher datas"]].map(([k, n]) => `<option value="${k}"${R.periodo === k ? " selected" : ""}>${n}</option>`).join("")}</select></div>
    ${R.periodo === "livre" ? `<div class="field"><label>De</label><input class="input" type="date" id="r-de" value="${R.de}"></div><div class="field"><label>Até</label><input class="input" type="date" id="r-ate" value="${R.ate}"></div>` : ""}
    ${def.id === "procuradas" ? `<div class="field"><label>Situação</label><select class="input" id="r-st">${[["pendente", "Pendentes"], ["comprada", "Compradas"], ["descartada", "Descartadas"], ["todas", "Todas"]].map(([k, n]) => `<option value="${k}"${R.status === k ? " selected" : ""}>${n}</option>`).join("")}</select></div>` : ""}
    ${def.id === "movimentacoes" ? `<div class="field"><label>Tipo</label><select class="input" id="r-tm"><option value="">Todos</option>${["entrada", "saida", "ajuste"].map(k => `<option value="${k}"${R.tipoMov === k ? " selected" : ""}>${tipoMov[k][2]}</option>`).join("")}</select></div>` : ""}
    ${def.id === "clientes" ? `<div class="field" style="min-width:220px"><label>Cliente</label><select class="input" id="r-cli"><option value="">Todos</option>${[...new Set(S.vendas.map(v => v.cliente_nome))].sort().map(n => `<option${R.cliente === n ? " selected" : ""}>${esc(n)}</option>`).join("")}</select></div>` : ""}
  </div>` : ""}
  <div class="card" id="r-area">
    <div class="rel-cab"><img src="logo-jj-motos-960.webp" alt=""><div><h2>${esc(r.titulo)}</h2><p>${esc(r.sub)} · emitido em ${new Date().toLocaleString("pt-BR")}</p></div></div>
    <div class="card-head nao-imprime"><div><h2>${esc(r.titulo)}</h2><small>${esc(r.sub)}</small></div></div>
    <div class="rel-resumo">${r.resumo.map(([a, b]) => `<div><span>${esc(a)}</span><strong>${esc(b)}</strong></div>`).join("")}</div>
    ${r.tabelas.map(htmlTabela).join("")}
  </div>`;
  el.querySelectorAll("[data-r]").forEach(b => b.onclick = () => { R.tipo = b.dataset.r; render(); });
  const on = (id, fn) => { const x = el.querySelector(id); if (x) x.onchange = e => { fn(e.target.value); render(); }; };
  on("#r-per", v => { R.periodo = v; if (v === "livre" && !R.de) { R.de = hoje().slice(0, 8) + "01"; R.ate = hoje(); } });
  on("#r-de", v => (R.de = v)); on("#r-ate", v => (R.ate = v)); on("#r-st", v => (R.status = v)); on("#r-tm", v => (R.tipoMov = v)); on("#r-cli", v => (R.cliente = v));
  el.querySelector("#r-pdf").onclick = () => window.print();
  el.querySelector("#r-baixar-pdf").onclick = async e => {
    const b = e.currentTarget; b.disabled = true;
    try { await baixarPDF(r); } catch (x) { toast(x.message || "Não consegui gerar o PDF.", true, 6000); }
    finally { b.disabled = false; }
  };
  el.querySelector("#r-csv").onclick = () => baixarCSV(r);
};

// ---------- Entrar / sair ----------
function mostrar(logado) { $("login").hidden = logado; $("app").hidden = !logado; }
async function entrarNoApp(banco, usuario) {
  if (banco === Remoto) {
    // estar logado não basta: a conta precisa estar na lista da oficina
    let eu = null, msg = "";
    try { eu = ((await rest("POST", "rpc/jj_eu", {})) || [])[0]; }
    catch (e) { msg = /jj_eu|schema cache/i.test(e.message) ? "O banco da oficina ainda não foi montado. Rode o arquivo SQL no Supabase." : e.message; }
    if (!eu) {
      if (!sessao) return;   // a sessão caiu: já voltou para a tela de entrada
      sair();
      $("l-erro").textContent = msg || "Este usuário não tem acesso à oficina. Peça ao administrador para criar o seu acesso.";
      $("l-erro").hidden = false;
      return;
    }
    usuario = eu.nome; S.papel = eu.papel;
  } else S.papel = "admin";
  B = banco; S.usuario = usuario; S.carregado = false; S.usuarios = null;
  $("sb-user").textContent = usuario + (banco === Local ? " · modo teste" : "");
  $("sb-versao").innerHTML = `Versão ${VERSAO_APP} <button class="btn sm ghost" data-acao="atualizar" type="button" title="Procurar atualização">${ic("atualizar", 13)} Atualizar</button>`;
  mostrar(true); render();
  await recarregar();
  if (banco === Local) aviso("Modo teste: os dados ficam só neste aparelho e não aparecem no painel.");
  render();
}
function sair() {
  const tk = sessao && sessao.access;
  if (tk && configurado) fetch(SERVIDOR.url + "/auth/v1/logout", { method: "POST", headers: { apikey: SERVIDOR.chave, Authorization: "Bearer " + tk } }).catch(() => {});
  sessao = null; gravar(CHAVE_SESSAO, null); gravar("jjmotos.modo", null);
  B = null; Object.assign(S, { pecas: [], clientes: [], vendas: [], movimentos: [], procuradas: [], carregado: false, papel: "usuario", usuarios: null });
  mostrar(false);
}
$("l-teste").hidden = !testeLiberado;
$("l-teste").onclick = () => { gravar("jjmotos.modo", "teste"); entrarNoApp(Local, "teste"); };
$("l-form").onsubmit = async e => {
  e.preventDefault();
  const err = $("l-erro"); err.hidden = true;
  if (!configurado) { err.textContent = "O banco da oficina ainda não foi ligado. Use o modo teste."; err.hidden = false; return; }
  let u = $("l-user").value.trim().toLowerCase(); if (!u.includes("@")) u += "@" + DOMINIO;
  const btn = $("l-btn"); btn.disabled = true; btn.textContent = "Entrando…";
  try {
    const { ok, j } = await auth("token?grant_type=password", { email: u, password: $("l-senha").value });
    if (!ok) throw new Error(/invalid/i.test(j.error_description || j.msg || j.message || "") ? "Usuário ou senha incorretos." : (j.error_description || j.msg || "Não foi possível entrar."));
    guardarSessao(j);
    $("l-senha").value = "";
    await entrarNoApp(Remoto, sessao.email.split("@")[0]);
  } catch (x) {
    err.textContent = x.message === "Failed to fetch" ? "Sem conexão com o banco." : x.message; err.hidden = false;
  } finally { btn.disabled = false; btn.textContent = "Entrar"; }
};

$("btn-atualizar").onclick = async () => { await recarregar(); render(); toast("Atualizado."); };
// outro aparelho pode ter lançado: atualiza ao voltar para o app e a cada minuto, sem atrapalhar quem está digitando
const digitando = () => { const a = document.activeElement; return a && a.closest && a.closest("#pagina, #modal") && /INPUT|SELECT|TEXTAREA/.test(a.tagName); };
async function atualizarQuieto() {
  if (!B || document.hidden || !$("modal").hidden || digitando()) return;
  await recarregar(true);
  if (!digitando() && $("modal").hidden) render();
}
document.addEventListener("visibilitychange", () => { if (!document.hidden) atualizarQuieto(); });
setInterval(atualizarQuieto, 60000);

// ---------- Início ----------
if (sessao && configurado) entrarNoApp(Remoto, (sessao.email || "").split("@")[0]);
else if (testeLiberado && ler("jjmotos.modo") === "teste") entrarNoApp(Local, "teste");
else mostrar(false);

if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});
})();
