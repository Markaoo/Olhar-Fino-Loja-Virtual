# Decisões técnicas

Registro das decisões do projeto. Cada item diz o que foi decidido, por quê e o que ainda falta.

## 2026-12-05 · Base técnica (Claude)

- **Next.js 16 (App Router) + React 19 + TypeScript**, hospedado na Vercel. As páginas públicas são geradas estáticas (rápidas e baratas). As rotas de servidor do próprio Next vão receber pedidos e webhooks de pagamento nas próximas etapas, sem precisar de um backend separado.
- **CSS Modules + variáveis CSS**, sem framework de estilo. A identidade fica em `src/app/globals.css`.
- **Fontes locais** (DM Sans e Cormorant Garamond via `@fontsource`). Elas vão junto no build, então nenhuma requisição sai para o Google Fonts.
- **Catálogo de demonstração** em `src/lib/catalog.ts`. Todos os itens têm `demo: true` e aparecem com a etiqueta "Demonstração". O site inteiro está com `noindex` até entrar o catálogo real.
- **Só fotos reais.** Produto sem foto mostra o contorno do formato com o aviso "foto em breve". Não usar imagem de óculos gerada nem 3D no lugar da foto do produto.
- **Compra provisória pelo WhatsApp.** O botão "Quero este modelo" abre o WhatsApp da loja com o modelo, a cor e o preço já escritos. Ele sai quando o checkout real entrar.
- **Cabeçalhos de segurança** em `next.config.ts`: a câmera fica liberada só para o próprio site (provador), e o site não pode ser embutido em outro.
- **package-lock.json ainda não versionado.** O envio foi feito pela API do GitHub. Quem tiver um clone local deve rodar `npm install` e commitar o lock.

## 2026-12-06 · Next.js substitui a interface Vite na main

- O dono escolheu manter esta versão (Next.js + TypeScript) como principal. A interface Vite do PR #1 (catálogo demonstrativo, sacola e provador manual) foi removida da main e continua no histórico (commit `7a4f563`).
- Motivo: esta versão já tem catálogo com as armações reais, fluxo de lentes, carrinho e checkout, e o Next permite rotas de servidor para pedidos e webhooks sem backend separado.
- Os documentos de contexto e de integração com o sistema interno (`docs/CONTEXTO_OLHAR_FINO.md`, `docs/INTEGRACAO_PEDIDOS.md`) continuam valendo e orientam as próximas etapas.
- As fontes saíram de `public/fonts` e vêm do pacote `@fontsource`.

## 2026-12-05 · Lentes, carrinho e checkout (Claude)

- O fluxo de lentes segue a sequência pedida pelo dono como referência de mercado: uso → tipo de lente (fina, superfina, multifocal) → campo de visão (multifocal) → tratamento → como enviar a receita → dados da receita → resumo. Os textos, a interface e o código são próprios.
- Opções e preços ficam em `src/lib/lenses.ts`. **Os preços são provisórios** e precisam ser trocados pelos da loja.
- A receita digitada é validada: esférico e cilíndrico em passos de 0,25, eixo obrigatório quando há cilíndrico, adição no multifocal e DP entre 45 e 80. O site avisa quando o grau passa do indicado para a lente escolhida.
- O carrinho fica no `localStorage`, guardando só as escolhas. Os preços são recalculados do catálogo a cada exibição. A receita digitada também fica lá até o pedido ser concluído, quando o carrinho é limpo. Na versão com banco, ela vai para o servidor e sai do navegador.
- O checkout ainda não grava pedido nem cobra. Ao finalizar, ele monta a mensagem do pedido, com a receita digitada, e o cliente envia pelo WhatsApp. Isso sai quando entrarem o gateway (sandbox) e a tabela de pedidos.
- Ainda não existe envio de foto ou PDF da receita. Ele depende do Supabase Storage com acesso restrito, por ser dado de saúde.
- O logo foi redesenhado em SVG (`src/components/LogoMark.tsx` e `src/app/icon.svg`) a partir da imagem enviada. Se houver o arquivo original em vetor, substituir.

## 2026-12-05 · Armações reais e fotos (Claude)

- O catálogo passou a ter 11 armações reais da loja, fotografadas pelo dono. Os nomes (bairros da região) são provisórios. Preços e estoque continuam de teste (`demo: true`, com o aviso "preço de teste").
- As medidas vêm da etiqueta da haste quando ela aparece na foto. Quando não aparece, `measurements` fica `null` e a página mostra "Confirmar com a loja".
- As fotos foram padronizadas por `scripts/padronizar_fotos.py`: quadrado 1000×1000, mesmo fundo neutro, balanço de branco, contraste e nitidez leves, centralização vertical. Não há recorte por IA nem montagem: é a foto real tratada. Uso: `python padronizar_fotos.py <pasta-origem> <pasta-destino> IMG_0001=slug-1 ...`.
- Fotos em que aparece etiqueta de preço ficaram de fora. As etiquetas brancas pequenas presas em algumas armações continuam: sai na próxima sessão de fotos.
- Quando o catálogo for para o Supabase, as fotos vão para o Storage (bucket público só de imagens de produto).

## 2026-12-05 · Banco: mesmo projeto Supabase do sistema interno

Decisão: a loja online usa o mesmo projeto Supabase ("Olhar Fino") do sistema da loja física. Assim produtos, estoque e pedidos ficam num lugar só.

Estado verificado em 05/12/2026:

- Todas as tabelas de `public` têm RLS ligado.
- O papel `anon` (visitante do site) não tem nenhuma permissão nas tabelas.
- Toda política exige `private.has_role(shop_id, ...)`, que depende de vínculo ativo em `memberships`. Um cliente que crie conta na loja online fica `authenticated`, mas sem vínculo não lê nem grava nada do sistema interno.

Regras para manter isso seguro:

1. O site público usa só a chave publicável (`anon`). A `service_role` fica apenas em variáveis de ambiente do servidor na Vercel e nunca vai para o navegador nem para o repositório.
2. O catálogo público sai de uma **visão restrita** (sem custo, localização, código de barras nem estoque exato), não da tabela `products` direto.
3. Pedidos online são criados pelo servidor (rota do Next), que confere preço e estoque no banco. Nunca confiar no preço enviado pelo navegador.
4. As tabelas novas da loja online (pedidos, itens, clientes online) entram num schema próprio, `store`, com RLS: o cliente só vê os próprios pedidos.
5. Rodar o Security Advisor do Supabase depois de cada migração.

Pendência do banco, já sinalizada pelo Advisor: ligar a "Leaked password protection" em Auth.

**Ainda não aplicado.** A migração da visão pública e do schema `store` precisa do ok do dono antes de rodar, porque o banco é o de produção do sistema interno. Rascunho:

```sql
-- Campos públicos que faltam em products (exemplo; confirmar com o sistema interno)
-- alter table public.products add column published boolean not null default false, ...;

create view store.catalog with (security_invoker = false) as
  select id, name, sku, category, price_cents,
         case when not stock_tracked or stock > minimum_stock then 'disponivel'
              when stock > 0 then 'ultimas' else 'encomenda' end as availability
  from public.products
  where published;
grant select on store.catalog to anon;
```

## Pagamento (a decidir)

- Começar no **modo de testes (sandbox)**. Dá para criar credenciais de teste numa conta de pessoa física.
- Para cobrar de verdade, o recomendado é uma conta PJ (CNPJ da loja): nota fiscal, repasses e chargeback ficam no nome da empresa.
- Mercado Pago, PagBank e Pagar.me aceitam Pix e cartão com webhook. Escolher quando a etapa 4 começar.

## Ordem das entregas

O provador virtual ficou para o fim (decisão do dono em 05/12/2026). Nova ordem: 1. fundação → 2. produtos reais e carrinho → 3. checkout em sandbox → 4. receita, lentes e retirada → 5. testes e publicação → 6. provador.

## Domínio

Ainda não há. Por enquanto vale o endereço `*.vercel.app`.
