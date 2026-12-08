/* Cliente Supabase compartilhado (loja e painel). Módulo ES carregado por CDN:
   não exige Node.js nem etapa de build, funciona direto no Render Static Site. */
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, STORAGE_BUCKET } from "./config.js";

export { SUPABASE_URL, STORAGE_BUCKET };

/** Cria um cliente. A loja usa um cliente sem sessão (sempre papel "anon"); o painel usa sessão persistente. */
export function makeClient(options = {}) {
  return createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, options);
}

/** Base das URLs públicas do bucket (termina com "/"). */
export const IMAGE_BASE = `${SUPABASE_URL}/storage/v1/object/public/${STORAGE_BUCKET}/`;

/** URL pública de um arquivo do bucket a partir do caminho salvo em product_images.path */
export function imageUrl(path) {
  return IMAGE_BASE + String(path).split("/").map(encodeURIComponent).join("/");
}
