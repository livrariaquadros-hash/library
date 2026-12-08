/* Dados da LOJA (público). Usa somente a chave publishable, sem sessão:
   toda leitura passa pelas políticas RLS do papel "anon". */
import { makeClient, IMAGE_BASE, imageUrl } from "./supabase.js";

export { IMAGE_BASE, imageUrl };

const sb = makeClient({
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
});

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const CHANNELS = new Set(["whatsapp", "shopee", "amazon"]);

/** Carrega categorias, produtos ATIVOS (com imagens e canais de venda) e configurações do site. */
export async function loadStorefront() {
  const [cats, prods, set] = await Promise.all([
    sb.from("categories").select("id,name,description,tint,sort_order")
      .order("sort_order", { ascending: true }).order("name", { ascending: true }),
    sb.from("products")
      .select("id,title,variant,description,author,publisher,category_id,subcategory,price,sale_price,stock,sku,featured,bestseller,status,created_at,product_images(path,is_main,position),sales_channels(channel,url,active)")
      .eq("status", "published")               // a loja nunca pede rascunhos/inativos
      .order("created_at", { ascending: false })
      .limit(1000),
    sb.from("site_settings")
      .select("whatsapp,message_template,opening_hours,help_text,site_url")
      .eq("id", 1).maybeSingle(),
  ]);
  for (const r of [cats, prods, set]) if (r.error) throw r.error;
  return { categories: cats.data || [], products: prods.data || [], settings: set.data || null };
}

/** Registra um clique (WhatsApp, Shopee ou Amazon). Falhas são silenciosas: nunca atrapalham a compra. */
export async function recordClick(productId, channel) {
  if (!UUID.test(String(productId)) || !CHANNELS.has(channel)) return;
  try { await sb.from("click_events").insert({ product_id: productId, channel }); } catch (e) { /* ignora */ }
}
