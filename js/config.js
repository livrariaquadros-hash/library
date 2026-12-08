/* ======================================================================
   Configuração pública do Supabase
   ----------------------------------------------------------------------
   Aqui só entram valores PÚBLICOS: a URL do projeto e a chave
   "publishable" (antiga anon). Elas podem ficar no navegador porque quem
   protege os dados são as políticas RLS do banco.

   NUNCA coloque neste arquivo (nem em qualquer arquivo do site) a chave
   "secret" / "service_role".
   ====================================================================== */
export const SUPABASE_URL = "https://onpzqcopqagjnkyaflnn.supabase.co";
export const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_ESVcf-UyYvrc2S7t_yHQQQ_ihoBmvSJ";

/* Bucket público de imagens dos produtos */
export const STORAGE_BUCKET = "product-images";
