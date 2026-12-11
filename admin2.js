/* ======================================================================
   PAINEL ADMINISTRATIVO — Livraria Quadros
   Autenticação: Supabase Auth (e-mail + senha).
   Autorização:  usuário precisa existir em public.admins (verificado aqui
                 para a interface E reforçado no banco por RLS/is_admin()).
   Segurança:    só a chave publishable; nenhuma chave secreta no navegador.
   ====================================================================== */
import { makeClient, imageUrl, STORAGE_BUCKET } from "./supabase.js";

const sb = makeClient({ auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } });

/* ---------------------------------------------------------------- utilidades */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const norm = (s) => String(s ?? "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
const money = (n) => Number(n).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const slug = (s) => norm(s).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "categoria";
const fdate = (iso) => { const d = new Date(iso); return isNaN(d) ? "—" : d.toLocaleDateString("pt-BR"); };
const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;

const IC = {
  home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  book: '<path d="M2 4h6a4 4 0 0 1 4 4v13a3 3 0 0 0-3-3H2z"/><path d="M22 4h-6a4 4 0 0 0-4 4v13a3 3 0 0 1 3-3h7z"/>',
  grid: '<rect x="3" y="3" width="7.5" height="7.5" rx="1.5"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="1.5"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="1.5"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.5"/>',
  trend: '<path d="m3 17 6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 16v-4M12 8h.01"/>',
  help: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3.5"/><path d="m5.6 5.6 3.9 3.9M14.5 14.5l3.9 3.9M18.4 5.6l-3.9 3.9M9.5 14.5l-3.9 3.9"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  l: '<path d="m15 18-6-6 6-6"/>', r: '<path d="m9 18 6-6-6-6"/>',
  plus: '<path d="M5 12h14M12 5v14"/>',
  trash: '<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/>',
  check: '<path d="m5 12 5 5 9-10"/>',
  edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  eyeoff: '<path d="M3 3l18 18M10.6 5.1A9.7 9.7 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.2 4M6.5 6.6C3.7 8.4 2 12 2 12s3.5 7 10 7a9.6 9.6 0 0 0 4-.9"/>',
  upload: '<path d="M12 16V4M7 9l5-5 5 5M4 20h16"/>',
  bag: '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/>',
  wa: '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22z"/><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5l1.2-1.4-2-1-1 .6a4 4 0 0 1-1.8-1.8l.6-1-1-2z"/>',
  out: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>',
  store: '<path d="M3 9l1.5-5h15L21 9"/><path d="M4 9v11h16V9"/><path d="M3 9a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0"/><path d="M10 20v-6h4v6"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/>',
};
const ic = (n, s = 20, w = 1.6) => `<svg class="ic" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[n]}</svg>`;

let toastT;
function toast(msg, kind) {
  const t = $("#toast");
  t.classList.toggle("err", kind === "err");
  t.innerHTML = ic(kind === "err" ? "info" : "check", 16) + `<span>${esc(msg)}</span>`;
  t.classList.add("on");
  clearTimeout(toastT);
  toastT = setTimeout(() => t.classList.remove("on"), kind === "err" ? 6000 : 2600);
}

/* ---------------------------------------------------------------- constantes */
const DEFAULT_HELP = "Tem dúvidas sobre o produto, disponibilidade, entrega ou deseja uma ajuda para realizar sua compra? Nossa equipe está pronta para atender você!";
const DEFAULT_MSG = "Olá! Estou no site da Livraria Quadros e gostaria de atendimento sobre o seguinte produto:\n\nProduto: {produto}\nPreço anunciado: {preco}\nLink: {link}\n\nGostaria de tirar algumas dúvidas.";
const DEFAULT_CATS = [
  ["biblias", "Bíblias", "King James, estudo, letra grande e edições de bolso.", "#D8D1BF"],
  ["cristaos", "Livros Cristãos", "Leituras para fortalecer a fé e a vida em comunidade.", "#B8C7BC"],
  ["literatura", "Literatura", "Clássicos nacionais e universais para reler sempre.", "#E9E5D6"],
  ["infantis", "Livros Infantis", "Contos, colorir e primeiras leituras.", "#E9E5D6"],
  ["devocionais", "Devocionais", "Um momento de pausa e oração a cada dia.", "#D8D1BF"],
  ["papelaria", "Papelaria", "Cadernos e canetas para escrever suas ideias.", "#B8C7BC"],
  ["escolares", "Materiais Escolares", "Tudo para a volta às aulas e para o estudo.", "#E9E5D6"],
  ["educativos", "Livros Educativos", "Apoio de estudo para todas as idades.", "#D8D1BF"],
];
const TABS = [["resumo", "home", "Resumo"], ["produtos", "book", "Produtos"], ["categorias", "grid", "Categorias"], ["atendimento", "help", "Atendimento"], ["metricas", "trend", "Métricas"]];
const IMG_TYPES = /^image\/(png|jpe?g|webp|gif|avif)$/i;
const MAX_IMG = 10 * 1024 * 1024;
const HOST = {
  shopee: [/(^|\.)shopee\.[a-z.]+$/i, /(^|\.)shp\.ee$/i],
  amazon: [/(^|\.)amazon\.[a-z.]+$/i, /(^|\.)(amzn\.(to|com|eu)|a\.co)$/i],
};

/* ---------------------------------------------------------------- estado */
const S = {
  user: null, isAdmin: false, tab: "resumo", mode: "list", form: null, errors: {},
  q: "", fcat: "all", fst: "all", fch: "all",
  products: [], cats: [], settings: null,
  clicks: { total: 0, whatsapp: 0, shopee: 0, amazon: 0, rows: [] },
  loading: false, busy: false, confirm: null, setDraft: null, blobs: [], leaving: false,
};
const blank = () => ({
  id: null, _exists: false, title: "", variant: "", author: "", publisher: "", category_id: "", subcategory: "", sku: "", description: "",
  price: "", sale_price: "", stock: "0", featured: false, bestseller: false, active: false,
  shopee: { on: false, url: "", had: false }, amazon: { on: false, url: "", had: false },
  main: null, gallery: [], removed: [],
});

/* ---------------------------------------------------------------- erros */
function errMsg(e) {
  const m = String((e && (e.message || e.error_description)) || e || ""), c = e && e.code;
  if (c === "PGRST301" || /jwt (expired|invalid)/i.test(m)) return "Sua sessão expirou. Entre novamente.";
  if (c === "42501" || /row-level security|permission denied/i.test(m))
    return "Sem permissão para esta operação. Confirme que sua conta está na tabela admins e que o script supabase/01_permissoes_api.sql foi executado.";
  if (c === "23514") {
    if (/products_check/.test(m)) return "O preço promocional deve ser menor que o preço original.";
    if (/price/.test(m)) return "O preço deve ser maior que zero.";
    if (/stock/.test(m)) return "O estoque não pode ser negativo.";
    if (/url/.test(m)) return "Os links de venda precisam começar com https://.";
    return "Algum valor informado não é aceito pelo banco.";
  }
  if (c === "23503") return "Este item está vinculado a outros registros e não pode ser removido.";
  if (c === "23505") return "Já existe um registro com este valor.";
  if (/failed to fetch|networkerror|load failed/i.test(m)) return "Sem conexão com o servidor. Tente novamente.";
  if (/maximum allowed size|too large|payload/i.test(m)) return "A imagem é grande demais.";
  if (/mime type/i.test(m)) return "Tipo de imagem não aceito.";
  return m || "Algo deu errado. Tente novamente.";
}
const isAuthErr = (e) => !!e && (e.code === "PGRST301" || e.status === 401 || /jwt (expired|invalid)/i.test(String(e.message || "")));

/* ---------------------------------------------------------------- telas */
function show(view) { for (const id of ["gate", "loginView", "appView"]) $("#" + id).hidden = id !== view; }
function resetState() {
  S.user = null; S.isAdmin = false; S.products = []; S.cats = []; S.settings = null; S.mode = "list"; S.form = null;
  S.errors = {}; S.tab = "resumo"; S.setDraft = null; S.clicks = { total: 0, whatsapp: 0, shopee: 0, amazon: 0, rows: [] };
  S.blobs.forEach((u) => URL.revokeObjectURL(u)); S.blobs = [];
}
function showLogin(msg) {
  resetState(); S.leaving = false; closeModal(true); show("loginView");
  const box = $("#loginErr");
  box.hidden = !msg;
  box.innerHTML = msg ? `${ic("info", 18)}<div>${esc(msg)}</div>` : "";
  $("#lgPass").value = ""; $("#lgBtn").classList.remove("busy");
  setTimeout(() => ($("#lgEmail").value ? $("#lgPass") : $("#lgEmail")).focus(), 30);
}
async function forceLogout(msg) {
  S.leaving = true;                                   // evita o aviso duplicado do onAuthStateChange
  try { await sb.auth.signOut(); } catch (e) { /* já sem sessão */ }
  showLogin(msg);
}

/* ---------------------------------------------------------------- autenticação */
async function checkAdmin(user) {
  const { data, error } = await sb.from("admins").select("user_id").eq("user_id", user.id).maybeSingle();
  if (error) throw error;
  return !!data;
}
function loginError(e) {
  const m = String(e && e.message || "");
  if (/invalid login credentials/i.test(m)) return "E-mail ou senha incorretos.";
  if (/email not confirmed/i.test(m)) return "Este e-mail ainda não foi confirmado.";
  if (/rate limit|too many/i.test(m) || (e && e.status === 429)) return "Muitas tentativas. Aguarde alguns minutos e tente de novo.";
  if (/failed to fetch|network/i.test(m)) return "Sem conexão com o servidor. Verifique a internet.";
  return "Não foi possível entrar. Tente novamente.";
}
async function doLogin(email, password) {
  const { data, error } = await sb.auth.signInWithPassword({ email, password });
  if (error) return loginError(error);
  try {
    if (!(await checkAdmin(data.user))) {
      await sb.auth.signOut();
      return "Esta conta não tem permissão de administrador.";
    }
  } catch (e) {
    await sb.auth.signOut().catch(() => {});
    console.error("[admin] verificação de permissão falhou", e);
    return e && (e.code === "42501" || /permission denied/i.test(e.message || ""))
      ? "O banco ainda não liberou o acesso do painel. Execute o script supabase/01_permissoes_api.sql no SQL Editor do Supabase."
      : "Não foi possível verificar suas permissões. Tente novamente.";
  }
  await enterApp(data.user);
  return null;
}
async function enterApp(user) {
  S.user = user; S.isAdmin = true;
  $("#who").innerHTML = `<b>Conectado como</b>${esc(user.email || "")}`;
  buildNav();
  show("appView");
  await refreshAll();
}
async function boot() {
  show("gate");
  try {
    const { data: { session } } = await sb.auth.getSession();
    if (session) {
      const { data, error } = await sb.auth.getUser();          // valida o token no servidor
      if (error) {
        if (error.status === 401 || error.status === 403 || /session/i.test(error.name || "")) await sb.auth.signOut().catch(() => {});
        return showLogin(error.status ? undefined : "Não foi possível verificar sua sessão. Verifique a conexão.");
      }
      if (await checkAdmin(data.user)) return enterApp(data.user);
      await sb.auth.signOut().catch(() => {});
      return showLogin("Esta conta não tem permissão de administrador.");
    }
  } catch (e) { console.error("[admin] boot", e); }
  showLogin();
}
/* Toda operação que grava passa por aqui: confirma sessão e perfil de administrador na interface (o banco confirma de novo por RLS). */
async function guard() {
  if (!S.isAdmin) throw new Error("Acesso negado.");
  const { data: { session } } = await sb.auth.getSession();
  if (!session) { await forceLogout("Sua sessão expirou. Entre novamente."); throw new Error("Sessão expirada."); }
}
sb.auth.onAuthStateChange((ev) => {                         // sem await de chamadas ao Supabase aqui dentro
  if (ev === "SIGNED_OUT" && S.isAdmin && !S.leaving) setTimeout(() => showLogin("Sessão encerrada."), 0);
});

/* ---------------------------------------------------------------- dados */
function normProduct(r) {
  const images = (r.product_images || []).slice().sort((a, b) => (b.is_main ? 1 : 0) - (a.is_main ? 1 : 0) || (a.position ?? 0) - (b.position ?? 0));
  const channels = Object.fromEntries((r.sales_channels || []).map((c) => [c.channel, c]));
  return { ...r, price: Number(r.price), sale_price: r.sale_price == null ? null : Number(r.sale_price), stock: Number(r.stock || 0), images, channels };
}
async function loadProducts() {
  const { data, error } = await sb.from("products")
    .select("*, product_images(id,path,is_main,position), sales_channels(channel,url,active)")
    .order("created_at", { ascending: false }).limit(1000);
  if (error) throw error;
  S.products = data.map(normProduct);
}
async function loadCats() {
  const { data, error } = await sb.from("categories").select("*").order("sort_order", { ascending: true }).order("name", { ascending: true });
  if (error) throw error;
  S.cats = data;
}
async function loadSettings() {
  const { data, error } = await sb.from("site_settings").select("*").eq("id", 1).maybeSingle();
  if (error) throw error;
  S.settings = data;
}
async function loadClicks() {
  const count = (ch) => sb.from("click_events").select("*", { count: "exact", head: true }).eq("channel", ch);
  const [w, s, a, rows] = await Promise.all([
    count("whatsapp"), count("shopee"), count("amazon"),
    sb.from("click_events").select("product_id,channel,created_at").order("created_at", { ascending: false }).limit(1000),
  ]);
  for (const r of [w, s, a, rows]) if (r.error) throw r.error;
  S.clicks = { whatsapp: w.count || 0, shopee: s.count || 0, amazon: a.count || 0, total: (w.count || 0) + (s.count || 0) + (a.count || 0), rows: rows.data || [] };
}
async function refreshAll() {
  S.loading = true; render();
  try {
    await Promise.all([loadProducts(), loadCats(), loadSettings(), loadClicks().catch((e) => console.warn("[admin] métricas indisponíveis", e))]);
  } catch (e) {
    console.error("[admin] carregar dados", e);
    if (isAuthErr(e)) return forceLogout("Sua sessão expirou. Entre novamente.");
    toast(errMsg(e), "err");
  }
  S.loading = false; render();
}
async function run(fn, { busyBtn } = {}) {
  if (S.busy) return false;
  S.busy = true; busyBtn && busyBtn.classList.add("busy");
  try { await guard(); await fn(); return true; }
  catch (e) {
    console.error("[admin]", e);
    if (isAuthErr(e)) { forceLogout("Sua sessão expirou. Entre novamente."); return false; }
    if (S.isAdmin) toast(errMsg(e), "err");
    return false;
  } finally { S.busy = false; busyBtn && busyBtn.classList.remove("busy"); }
}

/* ---------------------------------------------------------------- navegação */
function buildNav() {
  $("#navMain").innerHTML = TABS.map(([k, i, l]) => `<button data-a="tab" data-k="${k}" title="${l}">${ic(i, 19)}<span class="t">${l}</span></button>`).join("");
  $("#navBottom").innerHTML = `<a href="index.html" target="_blank" rel="noopener" title="Ver a loja">${ic("store", 19)}<span class="t">Ver a loja</span></a>
    <button data-a="logout" class="danger" title="Sair">${ic("out", 19)}<span class="t">Sair</span></button>`;
  $("#menuBtn").innerHTML = ic("menu", 20); $("#sbToggle").innerHTML = ic("r", 18);
  $("#topNew").innerHTML = `${ic("plus", 16)} Novo produto`; $("#topOut").innerHTML = ic("out", 18);
}
function closeNav() { $("#sidebar").classList.remove("open", "exp"); $("#navScrim").classList.remove("on"); $("#menuBtn").setAttribute("aria-expanded", "false"); }
function goTab(k) {
  S.tab = k; S.mode = "list"; S.form = null; S.errors = {}; S.setDraft = null; closeNav(); render();
  window.scrollTo({ top: 0, behavior: "auto" });
  if (k === "metricas") loadClicks().then(() => S.tab === "metricas" && S.mode === "list" && render()).catch((e) => toast(errMsg(e), "err"));
}

/* ---------------------------------------------------------------- render */
function render() {
  if (!S.isAdmin) return;
  $$("#navMain [data-k]").forEach((b) => { const on = b.dataset.k === S.tab; b.classList.toggle("on", on); on ? b.setAttribute("aria-current", "page") : b.removeAttribute("aria-current"); });
  const v = $("#aview");
  let html;
  if (S.loading) html = `<div class="adm-h"><div><div class="eyebrow">Administração</div><h1 class="h2">Carregando…</h1></div></div><div class="tiles"><div class="skel"></div><div class="skel"></div><div class="skel"></div><div class="skel"></div></div>`;
  else if (S.mode === "form") html = formHTML();
  else html = ({ resumo: resumoHTML, produtos: produtosHTML, categorias: categoriasHTML, atendimento: atendHTML, metricas: metricasHTML }[S.tab])();
  v.innerHTML = html;
  v.classList.remove("enter"); void v.offsetWidth; if (!RM) v.classList.add("enter");
}
const head = (eyebrow, title, extra = "") => `<div class="adm-h"><div><div class="eyebrow">${esc(eyebrow)}</div><h1 class="h2">${esc(title)}</h1></div>${extra}</div>`;
const tile = (l, v, h) => `<div class="tile"><span>${esc(l)}</span><b>${esc(v)}</b>${h ? `<small>${esc(h)}</small>` : ""}</div>`;
const chip = (on) => `<span class="chip-s ${on ? "ok" : "warn"}">${on ? "Ativo" : "Inativo"}</span>`;
const catName = (id) => (S.cats.find((c) => c.id === id) || { name: "Sem categoria" }).name;
const thumb = (p) => p.images[0] ? `<div class="th"><img src="${esc(imageUrl(p.images[0].path))}" alt="" loading="lazy"></div>` : `<div class="th ph0">${ic("book", 18)}</div>`;
const waReady = () => String((S.settings && S.settings.whatsapp) || "").replace(/\D/g, "").length >= 10;

/* ---------- Resumo ---------- */
function resumoHTML() {
  const n = S.products.length, ativos = S.products.filter((p) => p.status === "published").length, inativos = n - ativos;
  const sem = S.products.filter((p) => !(p.stock > 0)).length, baixo = S.products.filter((p) => p.stock > 0 && p.stock <= 3).length;
  const recent = S.products.slice(0, 5);
  return `${head("Administração", "Painel da Livraria Quadros", `<button class="btn pri" data-a="newprod">${ic("plus", 18)} Cadastrar produto</button>`)}
  ${!S.cats.length ? `<div class="alert">${ic("info", 18)}<div><b>Nenhuma categoria cadastrada.</b> Os produtos precisam de uma categoria. <button class="lnk" data-a="seedcats">Criar as categorias padrão da loja</button> ou <button class="lnk" data-a="tab" data-k="categorias">cadastrar manualmente</button>.</div></div>` : ""}
  ${!waReady() ? `<div class="alert">${ic("info", 18)}<div><b>Número de WhatsApp não configurado.</b> O botão de atendimento fica desativado na loja até você informar o número. <button class="lnk" data-a="tab" data-k="atendimento">Configurar agora</button></div></div>` : ""}
  <div class="tiles">${tile("Total de produtos", n)}${tile("Produtos ativos", ativos)}${tile("Produtos inativos", inativos)}${tile("Categorias cadastradas", S.cats.length)}${tile("Sem estoque", sem, baixo ? baixo + " com estoque baixo" : "")}${tile("Cliques registrados", S.clicks.total)}</div>
  <div class="two"><section class="pnl"><h3>Últimos produtos cadastrados</h3>
    ${recent.length ? `<div class="tw" style="box-shadow:none"><table class="tbl" style="min-width:520px"><tbody>${recent.map((p) => `<tr><td style="width:60px">${thumb(p)}</td><td><b>${esc(p.title)}</b><small>${esc(catName(p.category_id))}</small></td><td>${p.sale_price ? `<b>${money(p.sale_price)}</b><small><s>${money(p.price)}</s></small>` : `<b>${money(p.price)}</b>`}</td><td>${chip(p.status === "published")}</td><td class="act"><button class="ib sm" data-a="edit" data-id="${esc(p.id)}" aria-label="Editar ${esc(p.title)}" title="Editar">${ic("edit", 16)}</button></td></tr>`).join("")}</tbody></table></div>`
      : `<p class="fine" style="margin-bottom:14px">Nenhum produto cadastrado ainda. Cadastre o primeiro para ele aparecer na loja.</p>`}
  </section>
  <section class="pnl"><h3>Acesso rápido</h3><div class="sc">
    <button class="btn pri" data-a="newprod">${ic("plus", 18)} Novo produto</button>
    <button class="btn out" data-a="tab" data-k="produtos">Ver todos os produtos</button>
    <button class="btn out" data-a="tab" data-k="categorias">Gerenciar categorias</button>
    <a class="btn out" href="index.html" target="_blank" rel="noopener">${ic("store", 18)} Ver a loja</a></div></section></div>`;
}

/* ---------- Produtos ---------- */
function filtered() {
  const q = norm(S.q);
  return S.products.filter((p) => {
    if (q && !norm([p.title, p.author, p.sku, p.publisher, p.variant].join(" ")).includes(q)) return false;
    if (S.fcat !== "all" && p.category_id !== S.fcat) return false;
    if (S.fst === "active" && p.status !== "published") return false;
    if (S.fst === "inactive" && p.status === "published") return false;
    const sh = p.channels.shopee && p.channels.shopee.active, am = p.channels.amazon && p.channels.amazon.active;
    if (S.fch === "shopee" && !sh) return false;
    if (S.fch === "amazon" && !am) return false;
    if (S.fch === "none" && (sh || am)) return false;
    return true;
  });
}
function listHTML() {
  const l = filtered();
  const count = `<div class="count" style="margin-bottom:10px">${l.length} de ${S.products.length} produtos</div>`;
  if (!l.length) return count + `<div class="none"><h3>Nenhum produto encontrado</h3><p>${S.products.length ? "Ajuste os filtros ou cadastre um novo produto." : "Cadastre o primeiro produto da livraria."}</p></div>`;
  return count + `<div class="tw"><table class="tbl"><thead><tr><th>Imagem</th><th>Produto</th><th>Categoria</th><th>Preço</th><th>Estoque</th><th>Canais</th><th>Status</th><th>Cadastro</th><th>Ações</th></tr></thead><tbody>
  ${l.map((p) => {
    const id = esc(p.id), on = p.status === "published";
    const sh = p.channels.shopee && p.channels.shopee.active, am = p.channels.amazon && p.channels.amazon.active;
    return `<tr><td>${thumb(p)}</td><td><b>${esc(p.title)}${p.variant ? ` <span style="font-weight:400;color:var(--muted)">· ${esc(p.variant)}</span>` : ""}</b><small>${esc(p.sku || "sem código")}</small></td>
      <td>${esc(catName(p.category_id))}</td>
      <td>${p.sale_price ? `<b>${money(p.sale_price)}</b><small><s>${money(p.price)}</s></small>` : `<b>${money(p.price)}</b>`}</td>
      <td class="${p.stock > 0 ? "" : "zero"}">${p.stock}</td>
      <td>${sh || am ? `${sh ? '<span class="mkc shopee">Shopee</span>' : ""}${am ? '<span class="mkc amazon">Amazon</span>' : ""}` : '<span class="fine">Nenhum</span>'}</td>
      <td>${chip(on)}</td><td>${fdate(p.created_at)}</td>
      <td class="act"><div class="ra">
        <button class="ib sm" data-a="edit" data-id="${id}" aria-label="Editar ${esc(p.title)}" title="Editar">${ic("edit", 16)}</button>
        <button class="ib sm" data-a="toggle" data-id="${id}" aria-label="${on ? "Desativar" : "Ativar"} ${esc(p.title)}" title="${on ? "Desativar (some da loja)" : "Ativar (aparece na loja)"}">${ic(on ? "eyeoff" : "eye", 16)}</button>
        ${on ? `<a class="ib sm" href="index.html#produto-${encodeURIComponent(p.id)}" target="_blank" rel="noopener" aria-label="Ver ${esc(p.title)} na loja" title="Ver na loja">${ic("store", 16)}</a>` : ""}
        <button class="ib sm" data-a="del" data-id="${id}" aria-label="Excluir ${esc(p.title)}" title="Excluir">${ic("trash", 16)}</button></div></td></tr>`;
  }).join("")}</tbody></table></div>`;
}
function produtosHTML() {
  const opt = (arr, cur) => arr.map(([k, t]) => `<option value="${esc(k)}" ${k === cur ? "selected" : ""}>${esc(t)}</option>`).join("");
  return `${head("Catálogo", "Produtos")}
  <div class="toolbar adm-tb"><div class="afil">
    <label class="sr" for="aq">Pesquisar</label><input class="sel grow" id="aq" data-in="q" type="search" placeholder="Pesquisar por nome, autor ou código" value="${esc(S.q)}">
    <label class="sr" for="afc">Categoria</label><select class="sel" id="afc" data-in="fcat">${opt([["all", "Todas as categorias"], ...S.cats.map((c) => [c.id, c.name])], S.fcat)}</select>
    <label class="sr" for="afh">Canal</label><select class="sel" id="afh" data-in="fch">${opt([["all", "Todos os canais"], ["shopee", "Com Shopee"], ["amazon", "Com Amazon"], ["none", "Sem link de compra"]], S.fch)}</select>
    <label class="sr" for="afs">Status</label><select class="sel" id="afs" data-in="fst">${opt([["all", "Todos os status"], ["active", "Ativos"], ["inactive", "Inativos"]], S.fst)}</select></div>
    <button class="btn pri" data-a="newprod">${ic("plus", 18)} Novo produto</button></div>
  <div id="plist">${listHTML()}</div>`;
}

/* ---------- Formulário de produto ---------- */
const gp = (o, k) => k.split(".").reduce((a, x) => (a == null ? a : a[x]), o);
function setPath(o, k, v) { const ks = k.split("."); let c = o; ks.slice(0, -1).forEach((x) => { c[x] = c[x] || {}; c = c[x]; }); c[ks[ks.length - 1]] = v; }
function fld(label, key, o = {}) {
  const v = gp(S.form, key), er = S.errors[key], id = "f_" + key.replace(/\W/g, "_");
  let inp;
  if (o.type === "textarea") inp = `<textarea id="${id}" data-f="${key}" rows="${o.rows || 5}">${esc(v ?? "")}</textarea>`;
  else if (o.type === "select") inp = `<select id="${id}" data-f="${key}">${o.options.map(([k, t]) => `<option value="${esc(k)}" ${k === v ? "selected" : ""}>${esc(t)}</option>`).join("")}</select>`;
  else inp = `<input id="${id}" data-f="${key}" type="${o.type || "text"}" ${o.step ? `step="${o.step}"` : ""} ${o.min != null ? `min="${o.min}"` : ""} value="${esc(v ?? "")}" ${o.ph ? `placeholder="${esc(o.ph)}"` : ""} ${o.mode ? `inputmode="${o.mode}"` : ""}>`;
  return `<label class="fl ${er ? "bad" : ""} ${o.wide ? "wide" : ""}" for="${id}"><span>${label}${o.req ? " *" : ""}</span>${inp}${er ? `<em role="alert">${esc(er)}</em>` : o.hint ? `<small>${o.hint}</small>` : ""}</label>`;
}
const chk = (label, key, hint) => `<label class="sw"><input type="checkbox" data-f="${key}" ${gp(S.form, key) ? "checked" : ""}><i></i><span><b>${label}</b>${hint ? `<small>${hint}</small>` : ""}</span></label>`;
function formHTML() {
  const f = S.form, isNew = !f._exists;
  const gal = f.gallery.map((g, i) => `<div class="gi"><img src="${esc(g.url)}" alt="Imagem ${i + 1} da galeria"><button type="button" class="x2" data-a="rmg" data-i="${i}" aria-label="Remover imagem ${i + 1}">${ic("x", 14)}</button><button type="button" class="mk" data-a="mkmain" data-i="${i}">Tornar principal</button></div>`).join("");
  return `<form id="pform" novalidate><div class="fh"><button type="button" class="lnk" data-a="cancel">${ic("l", 14)} Voltar para a lista</button>
    <h1 class="h2" style="font-size:32px">${isNew ? "Novo produto" : "Editar produto"}</h1>${chip(f.active)}</div>
    ${Object.keys(S.errors).length ? `<div class="alert err" role="alert">${ic("info", 18)}<div>Revise os campos destacados antes de salvar.</div></div>` : ""}
    ${!S.cats.length ? `<div class="alert">${ic("info", 18)}<div><b>Cadastre uma categoria primeiro.</b> <button type="button" class="lnk" data-a="seedcats">Criar as categorias padrão</button></div></div>` : ""}
    <section class="pnl"><h3>Informações do produto</h3><div class="fg">
      ${fld("Nome do produto", "title", { req: 1, wide: 1 })}${fld("Autor ou fabricante", "author")}${fld("Editora ou marca", "publisher")}
      ${fld("Categoria", "category_id", { req: 1, type: "select", options: [["", "Selecione…"], ...S.cats.map((c) => [c.id, c.name])] })}${fld("Subcategoria", "subcategory", { ph: "Ex.: Letra grande" })}
      ${fld("Edição ou variação", "variant", { ph: "Ex.: Capa preta", hint: "Aparece junto ao nome, quando preenchido." })}${fld("Código ou SKU", "sku")}
      ${fld("Descrição", "description", { type: "textarea", rows: 6, wide: 1 })}</div></section>
    <section class="pnl"><h3>Preço e estoque</h3><div class="fg">
      ${fld("Preço (R$)", "price", { req: 1, type: "number", step: "0.01", min: 0, mode: "decimal" })}${fld("Preço promocional (R$)", "sale_price", { type: "number", step: "0.01", min: 0, mode: "decimal", hint: "Deixe em branco se não houver promoção. Precisa ser menor que o preço." })}
      ${fld("Quantidade em estoque", "stock", { req: 1, type: "number", step: "1", min: 0, mode: "numeric" })}</div></section>
    <section class="pnl"><h3>Imagens</h3><div class="imgs"><div><div class="mi">${f.main ? `<img src="${esc(f.main.url)}" alt="Imagem principal">` : `<div class="ph">Sem imagem principal.<br>A loja mostrará uma capa gerada.</div>`}</div>
      <div class="ia"><label class="btn out sm" for="fMain">${ic("upload", 16)} Imagem principal</label><input class="sr" id="fMain" type="file" accept="image/png,image/jpeg,image/webp,image/gif,image/avif" data-file="main">${f.main ? `<button type="button" class="btn out sm" data-a="rmmain">Remover</button>` : ""}</div></div>
      <div><div class="gl">${gal || `<p class="fine">Nenhuma imagem adicional.</p>`}</div><div class="ia"><label class="btn out sm" for="fGal">${ic("plus", 16)} Adicionar imagens</label><input class="sr" id="fGal" type="file" accept="image/png,image/jpeg,image/webp,image/gif,image/avif" multiple data-file="gallery"></div></div></div>
      <p class="fine" style="margin-top:12px">PNG, JPG, WEBP, GIF ou AVIF, até 10 MB cada. Imagens grandes são otimizadas automaticamente. O envio acontece quando você salva o produto.</p></section>
    <section class="pnl"><h3>Canais de venda</h3><p class="fine" style="margin-bottom:14px">Cada canal é independente. Só aparecem na loja os botões ativos com link válido (https).</p>
      <div class="chn"><div class="chn-h shopee">${chk("Comprar pela Shopee", "shopee.on")}</div>${fld("Link do produto na Shopee", "shopee.url", { type: "url", ph: "https://shopee.com.br/…", wide: 1 })}</div>
      <div class="chn"><div class="chn-h amazon">${chk("Comprar pela Amazon", "amazon.on")}</div>${fld("Link do produto na Amazon", "amazon.url", { type: "url", ph: "https://www.amazon.com.br/…", wide: 1 })}</div></section>
    <section class="pnl"><h3>Atendimento pelo WhatsApp</h3>
      <div class="hint-row"><span class="chip-s ${waReady() ? "ok" : "warn"}">${waReady() ? "Ativo na loja" : "Número não configurado"}</span></div>
      <p class="fine" style="margin-top:10px">O botão “Conversar pelo WhatsApp” aparece automaticamente na página de todo produto ativo, com mensagem pronta citando o produto e o preço. O número e o texto são definidos na aba <button type="button" class="lnk" data-a="tab" data-k="atendimento">Atendimento</button>.</p></section>
    <section class="pnl"><h3>Exibição na loja</h3><div class="sws">
      ${chk("Produto ativo", "active", "Quando ativo, o produto aparece no catálogo público. Desmarque para ocultá-lo sem excluir.")}
      ${chk("Produto em destaque", "featured", "Aparece no carrossel do topo da loja (3 produtos por slide, até 4 slides) e em “Leituras que despertam novas ideias”.")}
      ${chk("Produto mais vendido", "bestseller", "Aparece em “Os favoritos dos nossos leitores”.")}</div></section>
    <div class="fa"><button type="button" class="btn out" data-a="cancel">Cancelar</button><button type="button" class="btn pri" data-a="save" id="saveBtn">${isNew ? "Cadastrar produto" : "Salvar alterações"}</button></div></form>`;
}
function formFrom(p) {
  const img = (i) => ({ id: i.id, path: i.path, url: imageUrl(i.path), orig: { is_main: !!i.is_main, position: i.position ?? 0 } });
  const ch = (c) => ({ on: !!(c && c.active), url: (c && c.url) || "", had: !!c });
  return {
    id: p.id, _exists: true, title: p.title || "", variant: p.variant || "", author: p.author || "", publisher: p.publisher || "",
    category_id: p.category_id || "", subcategory: p.subcategory || "", sku: p.sku || "", description: p.description || "",
    price: String(p.price), sale_price: p.sale_price == null ? "" : String(p.sale_price), stock: String(p.stock),
    featured: !!p.featured, bestseller: !!p.bestseller, active: p.status === "published",
    shopee: ch(p.channels.shopee), amazon: ch(p.channels.amazon),
    main: p.images[0] ? img(p.images[0]) : null, gallery: p.images.slice(1).map(img), removed: [],
  };
}
function collectForm() { $$("#pform [data-f]").forEach((el) => setPath(S.form, el.dataset.f, el.type === "checkbox" ? el.checked : el.value)); }
function validate(f) {
  const e = {}, t = (s) => String(s ?? "").trim();
  if (!t(f.title)) e.title = "Informe o nome do produto.";
  if (!t(f.category_id) || !S.cats.some((c) => c.id === f.category_id)) e.category_id = "Escolha uma categoria.";
  const price = parseFloat(String(f.price).replace(",", "."));
  if (!(price > 0)) e.price = "Informe um preço maior que zero.";
  if (t(f.sale_price)) {
    const s = parseFloat(String(f.sale_price).replace(",", "."));
    if (!(s > 0)) e.sale_price = "Preço promocional inválido.";
    else if (price > 0 && s >= price) e.sale_price = "Deve ser menor que o preço.";
  }
  if (t(f.stock) === "" || !(parseInt(f.stock, 10) >= 0) || !/^\d+$/.test(t(f.stock))) e.stock = "Informe o estoque (0 ou mais, número inteiro).";
  [["shopee", "Shopee"], ["amazon", "Amazon"]].forEach(([k, n]) => {
    const c = f[k], url = t(c.url);
    if (c.on && !url) { e[k + ".url"] = `Cole o link do anúncio na ${n} ou desative o canal.`; return; }
    if (url) {
      let u = null; try { u = new URL(url); } catch (x) { /* inválida */ }
      if (!u || u.protocol !== "https:" || !HOST[k].some((re) => re.test(u.hostname))) e[k + ".url"] = `Informe um link https válido da ${n}.`;
    }
  });
  return e;
}

/* ---------- imagens ---------- */
const EXT = { "image/webp": "webp", "image/jpeg": "jpg", "image/png": "png", "image/gif": "gif", "image/avif": "avif" };
async function prepareImage(file) {            // reduz fotos grandes (máx. 1600 px) para a loja carregar rápido
  if (!/^image\/(jpeg|png|webp)$/i.test(file.type)) return file;
  try {
    const bmp = await createImageBitmap(file), max = 1600, sc = Math.min(1, max / Math.max(bmp.width, bmp.height));
    if (sc === 1 && file.size < 1.5 * 1024 * 1024) { bmp.close && bmp.close(); return file; }
    const w = Math.round(bmp.width * sc), h = Math.round(bmp.height * sc);
    const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
    cv.getContext("2d").drawImage(bmp, 0, 0, w, h); bmp.close && bmp.close();
    const blob = await new Promise((r) => cv.toBlob(r, "image/webp", 0.86));
    return blob && blob.type === "image/webp" && blob.size < file.size ? blob : file;
  } catch (e) { return file; }
}
function addFiles(files, target) {
  collectForm();
  let n = 0;
  for (const file of files) {
    if (!IMG_TYPES.test(file.type)) { toast(`“${file.name}” não é uma imagem aceita (PNG, JPG, WEBP, GIF ou AVIF).`, "err"); continue; }
    if (file.size > MAX_IMG) { toast(`“${file.name}” passa de 10 MB.`, "err"); continue; }
    const url = URL.createObjectURL(file); S.blobs.push(url);
    const item = { file, url };
    if (target === "main") {
      if (S.form.main && S.form.main.id) S.form.removed.push({ id: S.form.main.id, path: S.form.main.path });
      S.form.main = item;
    } else S.form.gallery.push(item);
    n++;
  }
  if (n) render();
}
const uniqueName = (id, ext) => `${id}/${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

/* ---------- salvar produto ---------- */
async function saveProduct(btn) {
  collectForm();
  const f = S.form;
  S.errors = validate(f);
  if (Object.keys(S.errors).length) {
    render(); toast("Corrija os campos destacados.", "err");
    const b = $(".fl.bad"); b && b.scrollIntoView({ block: "center", behavior: RM ? "auto" : "smooth" });
    return;
  }
  const uploaded = [];
  const ok = await run(async () => {
    const t = (s) => String(s ?? "").trim();
    const price = Math.round(parseFloat(String(f.price).replace(",", ".")) * 100) / 100;
    const sale = t(f.sale_price) ? Math.round(parseFloat(String(f.sale_price).replace(",", ".")) * 100) / 100 : null;
    const row = {
      title: t(f.title), variant: t(f.variant), description: t(f.description), author: t(f.author), publisher: t(f.publisher),
      category_id: f.category_id, subcategory: t(f.subcategory), price, sale_price: sale, stock: parseInt(f.stock, 10) || 0,
      sku: t(f.sku) || null, featured: !!f.featured, bestseller: !!f.bestseller, status: f.active ? "published" : "draft",
      updated_at: new Date().toISOString(),
    };
    let id = f.id;
    if (id) {
      const { error } = await sb.from("products").update(row).eq("id", id);
      if (error) throw error;
    } else {
      const { data, error } = await sb.from("products").insert(row).select("id").single();
      if (error) throw error;
      id = data.id; f.id = id; f._exists = true;
    }

    /* canais de venda (Shopee / Amazon) */
    for (const ch of ["shopee", "amazon"]) {
      const c = f[ch], url = t(c.url);
      if (url) {
        const { error } = await sb.from("sales_channels").upsert({ product_id: id, channel: ch, url, active: !!c.on }, { onConflict: "product_id,channel" });
        if (error) throw error;
        c.had = true;
      } else if (c.had) {
        const { error } = await sb.from("sales_channels").delete().eq("product_id", id).eq("channel", ch);
        if (error) throw error;
        c.had = false;
      }
    }

    /* imagens: primeiro envia os arquivos novos ao Storage, depois grava/atualiza product_images */
    const items = [];
    if (f.main) items.push(f.main);
    f.gallery.forEach((g) => items.push(g));
    try {
      for (const it of items) {
        if (!it.file) continue;
        const blob = await prepareImage(it.file);
        const path = uniqueName(id, EXT[blob.type] || EXT[it.file.type] || "jpg");
        const { error } = await sb.storage.from(STORAGE_BUCKET).upload(path, blob, { contentType: blob.type || it.file.type, cacheControl: "31536000", upsert: false });
        if (error) throw error;
        uploaded.push(path); it.path = path; it.file = null;
      }
      for (let i = 0; i < items.length; i++) {
        const it = items[i], is_main = i === 0;
        if (it.id) {
          if (!it.orig || it.orig.is_main !== is_main || it.orig.position !== i) {
            const { error } = await sb.from("product_images").update({ is_main, position: i }).eq("id", it.id);
            if (error) throw error;
            it.orig = { is_main, position: i };
          }
        } else {
          const { data, error } = await sb.from("product_images").insert({ product_id: id, path: it.path, is_main, position: i }).select("id").single();
          if (error) throw error;
          it.id = data.id; it.orig = { is_main, position: i };
        }
      }
    } catch (e) {
      /* falha no meio das imagens: apaga do Storage só o que ainda não virou registro */
      const orphan = uploaded.filter((p) => !items.some((it) => it.path === p && it.id));
      if (orphan.length) await sb.storage.from(STORAGE_BUCKET).remove(orphan).catch(() => {});
      await loadProducts().catch(() => {});
      throw e;
    }
    /* imagens removidas pelo usuário */
    const gone = f.removed.slice();
    for (const r of gone) {
      const { error } = await sb.from("product_images").delete().eq("id", r.id);
      if (error) throw error;
    }
    if (gone.length) {
      const { error } = await sb.storage.from(STORAGE_BUCKET).remove(gone.map((r) => r.path));
      if (error) toast("Produto salvo, mas alguns arquivos antigos não puderam ser apagados do Storage.", "err");
    }
    f.removed = [];
    await loadProducts();
    S.blobs.forEach((u) => URL.revokeObjectURL(u)); S.blobs = [];
    S.mode = "list"; S.form = null; S.errors = {}; S.tab = "produtos";
    render(); window.scrollTo({ top: 0, behavior: "auto" });
    toast(f.active ? "Produto salvo e ativo na loja." : "Produto salvo como inativo.");
  }, { busyBtn: btn });
  if (!ok && S.isAdmin && S.mode === "form") render();
}

/* ---------- Categorias ---------- */
function categoriasHTML() {
  return `${head("Catálogo", "Categorias", !S.cats.length ? `<button class="btn out" data-a="seedcats">Criar categorias padrão</button>` : "")}
  <section class="pnl"><h3>Categorias</h3><div class="cl">${S.cats.map((c) => {
    const n = S.products.filter((p) => p.category_id === c.id).length, id = esc(c.id);
    return `<div class="cr" style="grid-template-columns:minmax(0,1fr) minmax(0,1.4fr) 90px auto"><label class="fl"><span>Nome</span><input id="cn_${id}" value="${esc(c.name)}" maxlength="80"></label><label class="fl"><span>Descrição</span><input id="cd_${id}" value="${esc(c.description || "")}" maxlength="200"></label>
    <label class="fl"><span>Ordem</span><input id="co_${id}" type="number" step="1" value="${esc(c.sort_order ?? 0)}"></label>
    <div class="ra"><span class="fine">${n} ${n === 1 ? "produto" : "produtos"}</span><button class="btn out sm" data-a="catsave" data-id="${id}">Salvar</button><button class="btn out sm" data-a="catdel" data-id="${id}">Excluir</button></div></div>`;
  }).join("") || `<p class="fine">Nenhuma categoria cadastrada.</p>`}</div></section>
  <section class="pnl" style="margin-top:20px"><h3>Nova categoria</h3><div class="cr" style="grid-template-columns:minmax(0,1fr) minmax(0,1.4fr) auto"><label class="fl"><span>Nome *</span><input id="cnNew" placeholder="Ex.: Presentes" maxlength="80"></label><label class="fl"><span>Descrição</span><input id="cdNew" maxlength="200"></label>
    <div class="ra"><button class="btn pri sm" data-a="catadd">${ic("plus", 16)} Adicionar</button></div></div></section>`;
}

/* ---------- Atendimento ---------- */
function atendHTML() {
  const base = S.setDraft || {
    whatsapp: (S.settings && S.settings.whatsapp) || "", opening_hours: (S.settings && S.settings.opening_hours) || "",
    help_text: (S.settings && S.settings.help_text) || DEFAULT_HELP, message_template: (S.settings && S.settings.message_template) || DEFAULT_MSG,
    site_url: (S.settings && S.settings.site_url) || "",
  };
  S.setDraft = base;
  const e = S.errors, sample = S.products.find((p) => p.status === "published") || S.products[0];
  const link = (base.site_url || location.origin + location.pathname.replace(/admin\.html$/, "")) + (sample ? "#produto-" + sample.id : "");
  const prev = String(base.message_template || "").split("{produto}").join(sample ? sample.title : "Nome do produto").split("{preco}").join(sample ? money(sample.sale_price || sample.price) : "R$ 0,00").split("{link}").join(link);
  return `${head("Loja", "Atendimento")}
  <form id="setForm" novalidate><section class="pnl"><h3>Atendimento pelo WhatsApp</h3><p class="fine" style="margin-bottom:14px">O WhatsApp é o canal de suporte e relacionamento. O botão aparece na página de todo produto ativo, independentemente dos links da Shopee ou da Amazon.</p><div class="fg">
    <label class="fl ${e.whatsapp ? "bad" : ""}"><span>Número oficial de atendimento</span><input data-s="whatsapp" inputmode="numeric" placeholder="5511999999999" value="${esc(base.whatsapp)}">${e.whatsapp ? `<em role="alert">${esc(e.whatsapp)}</em>` : `<small>DDD + número. Se você não informar o código do país, usamos 55 (Brasil). Ex.: 11 99999-9999.</small>`}</label>
    <label class="fl"><span>Horário de atendimento</span><input data-s="opening_hours" placeholder="Ex.: Segunda a sexta, das 9h às 18h" value="${esc(base.opening_hours)}" maxlength="120"></label>
    <label class="fl wide"><span>Texto exibido no card “Precisa de ajuda?”</span><textarea data-s="help_text" rows="3" maxlength="500">${esc(base.help_text)}</textarea></label>
    <label class="fl wide"><span>Mensagem automática</span><textarea data-s="message_template" rows="7" maxlength="1000">${esc(base.message_template)}</textarea><small>Use {produto}, {preco} e {link}; são trocados pelos dados do produto.</small></label>
    <label class="fl wide ${e.site_url ? "bad" : ""}"><span>Endereço público da loja (opcional)</span><input data-s="site_url" type="url" placeholder="https://…" value="${esc(base.site_url)}">${e.site_url ? `<em role="alert">${esc(e.site_url)}</em>` : `<small>Usado para montar o link do produto na mensagem. Se vazio, usa o endereço atual da loja.</small>`}</label></div></section>
    <section class="pnl" style="margin-top:20px"><h3>Pré-visualização da mensagem</h3><pre class="wapre">${esc(prev)}</pre></section>
    <div class="fa"><button type="button" class="btn out" data-a="setreset">Restaurar textos padrão</button><button type="button" class="btn pri" data-a="setsave">Salvar configurações</button></div></form>`;
}
function collectSet() { $$("#setForm [data-s]").forEach((el) => { S.setDraft[el.dataset.s] = el.value; }); }

/* ---------- Métricas ---------- */
function metricasHTML() {
  const by = {};
  S.clicks.rows.forEach((r) => { const k = r.product_id || "_"; const o = by[k] = by[k] || { t: 0, whatsapp: 0, shopee: 0, amazon: 0 }; o.t++; o[r.channel]++; });
  const rows = Object.entries(by).sort((a, b) => b[1].t - a[1].t).slice(0, 30);
  const name = (id) => { const p = S.products.find((x) => x.id === id); return p ? p.title : "Produto removido"; };
  return `${head("Loja", "Métricas")}
  <div class="tiles">${tile("Cliques no WhatsApp", S.clicks.whatsapp)}${tile("Cliques na Shopee", S.clicks.shopee)}${tile("Cliques na Amazon", S.clicks.amazon)}${tile("Total de cliques", S.clicks.total)}</div>
  <section class="pnl" style="margin-top:20px"><h3>Cliques por produto</h3>${rows.length
    ? `<div class="tw" style="box-shadow:none"><table class="tbl" style="min-width:560px"><thead><tr><th>Produto</th><th>WhatsApp</th><th>Shopee</th><th>Amazon</th><th>Total</th></tr></thead><tbody>${rows.map(([id, o]) => `<tr><td>${esc(id === "_" ? "Produto removido" : name(id))}</td><td>${o.whatsapp}</td><td>${o.shopee}</td><td>${o.amazon}</td><td><b>${o.t}</b></td></tr>`).join("")}</tbody></table></div>`
    : `<p class="fine">Ainda não há cliques registrados.</p>`}
  <p class="fine" style="margin-top:12px">Os números representam cliques nos botões, não compras confirmadas. A tabela considera os 1.000 cliques mais recentes; os totais acima consideram todos.</p></section>`;
}

/* ---------- confirmação ---------- */
function confirmBox(title, text, okLabel, fn) {
  S.confirm = fn;
  const m = $("#modal"); m.className = "modal sm";
  m.innerHTML = `<div class="box" tabindex="-1"><button class="x" data-a="closeModal" aria-label="Fechar">${ic("x")}</button><h3>${esc(title)}</h3><p>${esc(text)}</p>
    <div class="fa" style="margin-top:22px"><button class="btn out" data-a="closeModal">Cancelar</button><button class="btn pri" data-a="confirmYes">${esc(okLabel)}</button></div></div>`;
  m.classList.add("on"); $("#scrim").classList.add("on"); setTimeout(() => $(".btn.pri", m).focus(), 60);
}
function closeModal(silent) { $("#modal").classList.remove("on"); $("#scrim").classList.remove("on"); S.confirm = null; void silent; }

/* ---------------------------------------------------------------- ações */
async function onAction(a) {
  const act = a.dataset.a, id = a.dataset.id;
  switch (act) {
    case "tab": goTab(a.dataset.k); break;
    case "logout": await forceLogout(); break;
    case "newprod": S.tab = "produtos"; S.mode = "form"; S.form = blank(); S.errors = {}; closeNav(); render(); window.scrollTo({ top: 0, behavior: "auto" }); break;
    case "edit": { const p = S.products.find((x) => x.id === id); if (!p) return; S.tab = "produtos"; S.mode = "form"; S.form = formFrom(p); S.errors = {}; render(); window.scrollTo({ top: 0, behavior: "auto" }); break; }
    case "cancel": S.blobs.forEach((u) => URL.revokeObjectURL(u)); S.blobs = []; S.mode = "list"; S.form = null; S.errors = {}; render(); break;
    case "save": await saveProduct(a); break;
    case "rmmain": collectForm(); if (S.form.main && S.form.main.id) S.form.removed.push({ id: S.form.main.id, path: S.form.main.path }); S.form.main = null; render(); break;
    case "rmg": { collectForm(); const g = S.form.gallery.splice(+a.dataset.i, 1)[0]; if (g && g.id) S.form.removed.push({ id: g.id, path: g.path }); render(); break; }
    case "mkmain": { collectForm(); const i = +a.dataset.i, g = S.form.gallery.splice(i, 1)[0]; if (S.form.main) S.form.gallery.unshift(S.form.main); S.form.main = g; render(); break; }
    case "toggle": {
      const p = S.products.find((x) => x.id === id); if (!p) return;
      const to = p.status === "published" ? "draft" : "published";
      await run(async () => {
        const { error } = await sb.from("products").update({ status: to, updated_at: new Date().toISOString() }).eq("id", id);
        if (error) throw error;
        p.status = to; if ($("#plist")) $("#plist").innerHTML = listHTML(); else render();
        toast(to === "published" ? "Produto ativado: já aparece na loja." : "Produto desativado: saiu da loja.");
      });
      break;
    }
    case "del": {
      const p = S.products.find((x) => x.id === id); if (!p) return;
      confirmBox("Excluir produto", `“${p.title}” será removido da loja e do painel, junto com suas imagens e links de venda. Esta ação não pode ser desfeita.`, "Excluir produto", async () => {
        await run(async () => {
          const paths = p.images.map((i) => i.path);
          const { error } = await sb.from("products").delete().eq("id", id);
          if (error) throw error;
          if (paths.length) { const r = await sb.storage.from(STORAGE_BUCKET).remove(paths); if (r.error) toast("Produto excluído, mas algumas imagens ficaram no Storage.", "err"); }
          S.products = S.products.filter((x) => x.id !== id);
          render(); toast("Produto excluído.");
        });
      });
      break;
    }
    case "confirmYes": { const fn = S.confirm; closeModal(true); if (fn) await fn(); break; }
    case "closeModal": closeModal(); break;
    case "seedcats":
      await run(async () => {
        const rows = DEFAULT_CATS.map(([cid, name, description, tint], i) => ({ id: cid, name, description, tint, sort_order: i }));
        const { error } = await sb.from("categories").upsert(rows, { onConflict: "id", ignoreDuplicates: true });
        if (error) throw error;
        await loadCats(); render(); toast("Categorias padrão criadas.");
      });
      break;
    case "catsave": {
      const name = $("#cn_" + CSS.escape(id)).value.trim();
      if (!name) { toast("Informe o nome da categoria.", "err"); return; }
      await run(async () => {
        const { error } = await sb.from("categories").update({ name, description: $("#cd_" + CSS.escape(id)).value.trim(), sort_order: parseInt($("#co_" + CSS.escape(id)).value, 10) || 0 }).eq("id", id);
        if (error) throw error;
        await loadCats(); render(); toast("Categoria salva.");
      });
      break;
    }
    case "catdel": {
      const n = S.products.filter((p) => p.category_id === id).length, c = S.cats.find((x) => x.id === id);
      if (n) { toast(`${n} ${n === 1 ? "produto usa" : "produtos usam"} esta categoria. Mova-${n === 1 ? "o" : "os"} para outra antes de excluir.`, "err"); return; }
      confirmBox("Excluir categoria", `A categoria “${c ? c.name : id}” será removida.`, "Excluir categoria", async () => {
        await run(async () => {
          const { error } = await sb.from("categories").delete().eq("id", id);
          if (error) throw error;
          await loadCats(); render(); toast("Categoria excluída.");
        });
      });
      break;
    }
    case "catadd": {
      const name = $("#cnNew").value.trim();
      if (!name) { toast("Informe o nome da categoria.", "err"); return; }
      await run(async () => {
        let cid = slug(name), k = 2; const used = new Set(S.cats.map((c) => c.id)); while (used.has(cid)) cid = slug(name) + "-" + k++;
        const tints = ["#E9E5D6", "#D8D1BF", "#B8C7BC"], order = S.cats.reduce((m, c) => Math.max(m, c.sort_order ?? 0), -1) + 1;
        const { error } = await sb.from("categories").insert({ id: cid, name, description: $("#cdNew").value.trim(), tint: tints[S.cats.length % 3], sort_order: order });
        if (error) throw error;
        await loadCats(); render(); toast("Categoria criada.");
      });
      break;
    }
    case "setreset": collectSet(); S.setDraft.help_text = DEFAULT_HELP; S.setDraft.message_template = DEFAULT_MSG; S.errors = {}; render(); break;
    case "setsave": {
      collectSet();
      const d = S.setDraft, errs = {};
      let digits = String(d.whatsapp || "").replace(/\D/g, "");
      if (digits) { if (digits.length <= 11) digits = "55" + digits; if (digits.length < 12 || digits.length > 15) errs.whatsapp = "Informe DDD + número (ex.: 11 99999-9999) ou o número completo com código do país."; }
      let siteUrl = String(d.site_url || "").trim();
      if (siteUrl) { try { const u = new URL(siteUrl); if (u.protocol !== "https:") throw 0; siteUrl = u.origin + u.pathname.replace(/\/?$/, "/"); } catch (x) { errs.site_url = "O endereço deve começar com https://"; } }
      if (Object.keys(errs).length) { S.errors = errs; render(); toast("Corrija os campos destacados.", "err"); return; }
      S.errors = {};
      await run(async () => {
        const row = { id: 1, whatsapp: digits || null, opening_hours: String(d.opening_hours || "").trim() || null, help_text: String(d.help_text || "").trim() || DEFAULT_HELP, message_template: String(d.message_template || "").trim() || DEFAULT_MSG, site_url: siteUrl || null };
        const { error } = await sb.from("site_settings").upsert(row, { onConflict: "id" });
        if (error) throw error;
        await loadSettings(); S.setDraft = null; render(); toast("Configurações salvas.");
      }, { busyBtn: a });
      break;
    }
  }
}

/* ---------------------------------------------------------------- eventos */
document.addEventListener("click", (e) => {
  const a = e.target.closest("[data-a]");
  if (a) { if (a.tagName !== "BUTTON" && a.tagName !== "LABEL") return; e.preventDefault(); onAction(a); return; }
  if (e.target.id === "modal") closeModal();
});
document.addEventListener("input", (e) => {
  const el = e.target.closest("[data-in]"); if (!el || el.tagName === "SELECT") return;
  S[el.dataset.in] = el.value; const l = $("#plist"); if (l) l.innerHTML = listHTML();
});
document.addEventListener("change", (e) => {
  const el = e.target.closest("[data-in]");
  if (el && el.tagName === "SELECT") { S[el.dataset.in] = el.value; const l = $("#plist"); if (l) l.innerHTML = listHTML(); return; }
  const f = e.target.closest("[data-file]");
  if (f && f.files && f.files.length) { addFiles([...f.files], f.dataset.file); f.value = ""; return; }
  const sw = e.target.closest("#pform [data-f]");
  if (sw && sw.type === "checkbox" && sw.dataset.f === "active") { collectForm(); render(); const n = $('#pform [data-f="active"]'); n && n.focus(); }
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") { if ($("#modal").classList.contains("on")) closeModal(); else closeNav(); }
});
$("#scrim").addEventListener("click", closeModal);
$("#navScrim").addEventListener("click", closeNav);
$("#menuBtn").onclick = () => { $("#sidebar").classList.add("open"); $("#navScrim").classList.add("on"); $("#menuBtn").setAttribute("aria-expanded", "true"); };
$("#sbToggle").onclick = () => { const s = $("#sidebar"), on = s.classList.toggle("exp"); $("#sbToggle").setAttribute("aria-expanded", on); $("#navScrim").classList.toggle("on", on); };

/* login */
$("#lgEye").innerHTML = ic("eye", 18);
$("#lgEye").onclick = () => {
  const i = $("#lgPass"), show = i.type === "password"; i.type = show ? "text" : "password";
  $("#lgEye").innerHTML = ic(show ? "eyeoff" : "eye", 18); $("#lgEye").setAttribute("aria-label", show ? "Ocultar senha" : "Mostrar senha");
};
$("#loginForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const email = $("#lgEmail").value.trim(), pass = $("#lgPass").value, box = $("#loginErr");
  const fail = (m) => { box.hidden = false; box.innerHTML = `${ic("info", 18)}<div>${esc(m)}</div>`; };
  if (!/^\S+@\S+\.\S+$/.test(email)) return fail("Informe um e-mail válido.");
  if (!pass) return fail("Informe a senha.");
  const btn = $("#lgBtn"); if (btn.classList.contains("busy")) return;
  box.hidden = true; btn.classList.add("busy"); btn.textContent = "Entrando…";
  const err = await doLogin(email, pass);
  btn.classList.remove("busy"); btn.textContent = "Entrar";
  if (err) { fail(err); $("#lgPass").value = ""; $("#lgPass").focus(); }
});

boot();
