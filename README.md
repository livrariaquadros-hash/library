# Livraria Quadros — loja + painel administrativo

Site estático (HTML, CSS e JavaScript com módulos ES) com Supabase como backend.
Não precisa de Node.js nem de build: funciona direto como **Static Site no Render**.

## Arquivos

| Arquivo | Função |
|---|---|
| `index.html` | Loja pública (mesmo design de antes). Lê produtos **ativos** do Supabase |
| `admin.html` | Painel administrativo (login, dashboard, produtos, categorias, atendimento, métricas) |
| `css/site.css` | CSS da loja, **idêntico** ao original |
| `css/admin.css` | Estilos extras do painel/login |
| `js/config.js` | URL do projeto e chave **publishable** (públicas) |
| `js/supabase.js` | Cliente Supabase compartilhado |
| `js/store.js` | Leitura do catálogo e registro de cliques (loja) |
| `js/admin.js` | Lógica do painel |
| `supabase/01_permissoes_api.sql` | GRANTs de acesso da API (já aplicado no seu projeto) |

## Publicar (GitHub + Render)

1. Envie **todos** estes arquivos para o repositório do GitHub (substituindo os antigos).
2. No Render, o serviço continua **Static Site**: *Build Command* vazio e *Publish Directory* `.`
3. Aguarde o deploy. A loja fica em `/` e o painel em `/admin.html`.

## Supabase

- **Auth → URL Configuration**: em *Site URL* coloque o endereço do seu site no Render.
- O painel só entra com e-mail e senha de um usuário cadastrado em `public.admins`.
  Hoje existe 1 administrador: `livrariaquadros@gmail.com`.
- Para incluir outro administrador: crie o usuário em *Authentication → Users* e rode
  `insert into public.admins(user_id) values ('<id do usuário>');`
- Se você recriar o banco, rode `supabase/01_permissoes_api.sql` no SQL Editor.

## Segurança

- O navegador usa somente a chave `sb_publishable_…`. **Nunca** coloque `service_role`/`secret` em nenhum arquivo.
- Quem protege os dados é o banco (RLS + `is_admin()`): visitantes só leem produtos `published`
  e só inserem cliques; somente administradores criam, editam ou excluem produtos, categorias,
  imagens, canais e configurações, e enviam arquivos ao bucket `product-images`.
- A interface também confere sessão e permissão antes de cada gravação.

## Como o painel grava

- `products` (status `published` = ativo na loja, `draft` = inativo), `sales_channels` (Shopee/Amazon),
  `product_images` (`path` no bucket, `is_main`, `position`), `categories`, `site_settings` (WhatsApp), `click_events` (métricas).
- Imagens: enviadas ao bucket `product-images` em `<id-do-produto>/<arquivo>`; fotos grandes são reduzidas para no máximo 1600 px (WebP) antes do envio.
