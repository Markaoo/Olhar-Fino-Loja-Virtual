# Decisões técnicas

Registro das decisões do projeto. Cada item diz o que foi decidido, por quê e o que ainda falta.

## 2026-12-07 · Catálogo no Supabase (aprovado pelo dono)

- **Tabelas novas** `store.products` (chave = slug) e `store.product_variants` (cor, amostra, disponibilidade, fotos). Nada do sistema interno foi alterado. `internal_product_id` fica pronto para ligar ao estoque de `public.products` (hoje vazio). `demo = true` marca preço/estoque provisórios; `published = false` tira da vitrine.
- **Fotos** no bucket público `produtos` (só jpeg/png/webp, até 5 MB, sem política de listagem). Na variação, `images` guarda o nome do arquivo no bucket (ex.: `barao-1.jpg`); a primeira é a principal. As 19 fotos de `public/produtos/` foram copiadas para lá.
- **Acesso:** RLS ligado e sem políticas; o site lê só pela função `public.store_catalog()`, liberada apenas para a chave secreta, no servidor. O navegador nunca fala com o banco.
- **No site:** `src/lib/catalog-server.ts` lê o catálogo (cache de 60 s), valida cada linha e monta a URL das fotos. O layout raiz entrega a lista ao navegador por `CatalogProvider` (carrinho, checkout, cabeçalho). O checkout recalcula o preço com o mesmo catálogo do banco. Sem `SUPABASE_URL`/`SUPABASE_SECRET_KEY`, ou se o banco falhar, vale a lista de reserva `localProducts` em `src/lib/catalog.ts`.
- **Como mudar um produto hoje:** editar no Supabase (Table Editor → schema `store`). Aparece no site em até 1 minuto (testado em produção trocando um preço). Produto novo: criar a linha em `products`, a variação em `product_variants` e subir a foto no bucket; a página dele é gerada no primeiro acesso. Provador: só para armações com recorte em `src/lib/tryon.ts`.
- **Falta:** tela de cadastro de produtos no sistema interno; ligar ao estoque real; preços reais (`demo = false`).

## 2026-12-07 · Só entrega em casa, frete grátis (decisão do dono)

- **Todo pedido online vai para a casa do cliente.** A opção "retirar na loja" saiu do checkout; o endereço é obrigatório. O tipo `retirada` continua no código só para ler pedidos antigos.
- **Frete grátis para todo o Brasil** (confirmado pelo dono em 07/12/2026). O custo do envio precisa estar embutido no preço; regiões distantes custam mais. Se a margem apertar, a alternativa é frete grátis acima de um valor mínimo.
- **Prazo:** óculos com lente ficam prontos em uns 5 dias úteis; depois vem o transporte, que depende do CEP. O site não promete prazo de entrega fechado.
- **Ajuste da armação só na loja.** A loja não presta ajuste a distância; se o cliente quiser, traz os óculos à loja na Lapa. DP e dúvidas de tamanho são orientadas pelo WhatsApp.
- **Envio:** Melhor Envio (agregador de transportadoras), com coleta da Loggi na loja. Como o frete é grátis, o checkout não precisa cotar frete: a equipe compra a etiqueta no painel do Melhor Envio quando o pedido fica pronto e manda o rastreio pelo WhatsApp. Integração por API (gerar etiqueta sozinho) fica para depois.
- **Embalagem:** óculos na flanela → estojo rígido → plástico bolha → caixa de papelão de parede dupla, com cartão da loja e nota fiscal, e a etiqueta por fora.
- **Mercado Pago em teste (07/12/2026):** aplicação "Loja Olhar Fino" (Checkout Transparente, Orders API), webhook de teste em `/api/webhooks/mercadopago` com os eventos de pagamento e Order. Em teste, o e-mail do pagador precisa ser `test@testuser.com` (senão dá 402 `invalid_users_involved`). Pix testado de ponta a ponta (pendente → aprovado pelo webhook). **Atenção:** pedidos de teste ficam gravados com `mode = live`, porque o token de teste tem cara de produção; antes de abrir a loja, apagar ou marcar esses pedidos.

## 2026-12-06 · Checkout com Mercado Pago (Claude)

- **Gateway: Mercado Pago.** Pix pela API de Orders (`POST /v1/orders`), com QR Code e copia e cola mostrados no próprio site. Cartão pelo Checkout Pro (`/checkout/preferences`): o cliente digita o cartão no ambiente do Mercado Pago, então o site nunca toca em dado de cartão. Parcelamento em até 12x; boleto excluído.
- **Preço sempre recalculado no servidor.** A rota `/api/checkout` recebe só as escolhas (produto, cor, lentes) e recalcula o total com `src/lib/pricing.ts`, o mesmo código do carrinho. Combinações de lente inválidas são recusadas.
- **Número do pedido** no formato `OF` + data (AAMMDD) + `-` + 5 caracteres, ex.: `OF261206-K7Q2M`, gerado no servidor. Ele vai como `external_reference` e como chave de idempotência nas chamadas ao Mercado Pago: se a mesma chamada for repetida (rede instável), não nasce outra cobrança. O botão de pagar fica travado enquanto a cobrança é gerada. **Pendente:** impedir que o cliente gere um segundo pedido ao refazer o checkout do zero; isso entra com a tabela de pedidos.
- **Situação do pagamento** em `/api/pagamento`, que consulta o Mercado Pago e confere se o `external_reference` bate com o pedido. A página `/pedido/[ref]` consulta a cada poucos segundos enquanto o Pix está pendente.
- **Webhook** em `/api/webhooks/mercadopago`. O corpo do aviso nunca é usado como verdade: só o id, e a situação real é consultada na API com o nosso token. Hoje só registra no log. **Pendente:** gravar o pedido no schema `store` e avisar o sistema interno.
- **Modo demonstração** quando `MP_ACCESS_TOKEN` não está definido: o fluxo inteiro funciona sem cobrar, com um QR Code de exemplo e botão para simular a aprovação. Assim o site pode ser mostrado antes de ter credenciais.
- **Credenciais** só em variável de ambiente do servidor (`MP_ACCESS_TOKEN`, `SITE_URL`). O dono configura na Vercel; ninguém cola token em código, chat ou repositório.
- **Receita fora do servidor.** A receita digitada não é enviada à rota de checkout nem ao Mercado Pago. Ela fica no navegador do cliente (resumo do pedido em `localStorage`, apagado após 30 dias) e só sai do aparelho quando o cliente envia a mensagem do pedido pelo WhatsApp. Quando houver banco com acesso restrito, ela passa a ir para lá.
- **Endereço de entrega:** preenchido pelo CEP via ViaCEP (só o CEP é enviado). O frete é combinado pelo WhatsApp até existir cálculo automático; o site deixa isso claro antes do pagamento.
- **Sem promessas não confirmadas.** Textos de garantia, troca e frete grátis só entram quando o dono confirmar. A faixa de confiança e as dúvidas falam apenas do que a loja já faz (retirada com ajuste, receita conferida, Pix/cartão, atendimento no WhatsApp).
- **Privacidade:** a página `/privacidade` descreve o que o código faz hoje. É rascunho para revisão do dono e precisa ser atualizada quando o banco de pedidos entrar.

## 2026-12-06 · Guia de lentes e ilustrações da marca (Claude)

- **Guia `/lentes`** com quatro ferramentas interativas em `src/components/lens/`: comparador de espessura (arrasta o grau e vê a borda de cada lente), zonas do multifocal por campo de visão, simulador de tratamentos (antirreflexo, filtro de luz azul, fotossensível) e "como ler a receita". As proporções são ilustrativas, e a página diz isso.
- As mesmas ferramentas aparecem em versão compacta dentro do fluxo de lentes, num "saiba mais" recolhível em cada etapa, para o cliente decidir sem sair da compra.
- Referências de mercado usadas como inspiração de funcionalidade (não de visual nem de texto): comparadores de espessura e simuladores de tratamento comuns em óticas online.
- **Ilustrações da marca** em `src/components/art/Scenes.tsx`: cenas na natureza (serra ao entardecer, mar, lago) com pessoas de óculos e a marca Olhar Fino, desenhadas em SVG. Servem de fundo da home e do guia. **Não representam produtos**: as armações à venda aparecem só em fotos reais. O rodapé avisa que as imagens de ambiente são ilustrativas.
- Fotos fotorrealistas geradas por IA para o fundo ficaram para depois: a geração de imagens pelo Vercel AI Gateway exige um cartão cadastrado na conta da Vercel. Se forem geradas, seguem a mesma regra: só ambiente, nunca no lugar da foto do produto.

## 2026-12-05 · Base técnica (Claude)

- **Next.js 16 (App Router) + React 19 + TypeScript**, hospedado na Vercel. As páginas públicas são geradas estáticas (rápidas e baratas). As rotas de servidor do próprio Next recebem pedidos e webhooks de pagamento, sem precisar de um backend separado.
- **CSS Modules + variáveis CSS**, sem framework de estilo. A identidade fica em `src/app/globals.css`.
- **Fontes locais** (DM Sans e Cormorant Garamond via `@fontsource`). Elas vão junto no build, então nenhuma requisição sai para o Google Fonts.
- **Catálogo de demonstração** em `src/lib/catalog.ts`. Todos os itens têm `demo: true` e aparecem com a etiqueta "Demonstração". O site inteiro está com `noindex` até entrar o catálogo real.
- **Só fotos reais.** Produto sem foto mostra o contorno do formato com o aviso "foto em breve". Não usar imagem de óculos gerada nem 3D no lugar da foto do produto.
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
- O carrinho fica no `localStorage`, guardando só as escolhas. Os preços são recalculados do catálogo a cada exibição.
- ~~O checkout ainda não grava pedido nem cobra.~~ Substituído pelo checkout com Mercado Pago em 06/12/2026 (acima).
- Ainda não existe envio de foto ou PDF da receita. Ele depende do Supabase Storage com acesso restrito, por ser dado de saúde.
- O logo foi redesenhado em SVG (`src/components/LogoMark.tsx` e `src/app/icon.svg`) a partir da imagem enviada. Se houver o arquivo original em vetor, substituir.

## 2026-12-05 · Armações reais e fotos (Claude)

- O catálogo passou a ter 11 armações reais da loja, fotografadas pelo dono. Os nomes (bairros da região) são provisórios. Preços e estoque continuam de teste (`demo: true`, com o aviso "preço de teste").
- As medidas vêm da etiqueta da haste quando ela aparece na foto. Quando não aparece, `measurements` fica `null` e a página mostra "Confirmar com a loja".
- As fotos foram padronizadas por `scripts/padronizar_fotos.py`: quadrado 1000×1000, mesmo fundo neutro, balanço de branco, contraste e nitidez leves, centralização vertical. Não há recorte por IA nem montagem: é a foto real tratada. Uso: `python padronizar_fotos.py <pasta-origem> <pasta-destino> IMG_0001=slug-1 ...`.
- Fotos em que aparece etiqueta de preço ficaram de fora. As etiquetas brancas pequenas presas em algumas armações continuam: sai na próxima sessão de fotos.
- **As 19 fotos de `public/produtos/` ainda não estão no GitHub** (a API usada só envia texto). Enviar pelo site do GitHub em `public/produtos/`.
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

Quando o schema `store` for aprovado, o webhook do Mercado Pago passa a gravar o pedido (com o `external_reference` como chave única, para o reenvio do aviso não duplicar) e a avisar o sistema interno conforme `docs/INTEGRACAO_PEDIDOS.md`.

## Pagamento

- ~~A decidir.~~ Decidido em 06/12/2026: Mercado Pago (ver acima).
- Começar com as **credenciais de teste**. Dá para criar numa conta de pessoa física.
- Para cobrar de verdade, o recomendado é uma conta PJ (CNPJ da loja): nota fiscal, repasses e chargeback ficam no nome da empresa.

## Ordem das entregas

O provador virtual ficou para o fim (decisão do dono em 05/12/2026). Nova ordem: 1. fundação → 2. produtos reais e carrinho → 3. checkout em sandbox → 4. receita, lentes e retirada → 5. testes e publicação → 6. provador.

## Provador virtual (06/12/2026)

- **Como funciona:** o MediaPipe Face Landmarker (`@mediapipe/tasks-vision` 1.3.0) roda no navegador do cliente, com GPU quando houver. Nenhuma imagem da câmera ou foto vai para o servidor. Motor e modelo são servidos pelo próprio site (sem CDN): o modelo `face_landmarker.task` fica em `public/provador/mediapipe/`; o motor wasm (15 MB, acima do limite de upload pelo GitHub) é copiado do `node_modules` por `scripts/copiar-mediapipe.mjs` no `predev`/`prebuild` e está no `.gitignore`.
- **Encaixe:** as pupilas (pontos 468 e 473) dão posição, inclinação e escala; o giro lateral vem da matriz de transformação do rosto. A escala usa o diâmetro da íris (~11,7 mm) para saber quantos pixels há por milímetro, e a armação é desenhada com a distância lente + ponte da gravação da haste (52 + 18 mm quando ainda não conferida).
- **Armações:** frente recortada da foto real, com as lentes vazadas, por `scripts/recortar_provador.py` (fundo estimado, bordas Canny, lentes = as duas regiões fechadas maiores). A saída traz as âncoras (centro de cada lente) que vão em `src/lib/tryon.ts`. Entraram Perdizes, Sumaré, Barão, Anastácio, Pinheiros e Vila Romana (a Vila teve a linha da prateleira apagada à mão). Ficaram de fora Lapa, Aurora, Pompeia e Jundiaí, cujas fotos são de 3/4 ou o recorte não separou a lente do aro: precisam de uma foto de frente, em fundo liso.
- **Limites conhecidos:** a armação é uma imagem plana (não acompanha bem rosto muito virado nem mostra as hastes); o tamanho é aproximado e a página diz isso. Não se deduz receita nem medida óptica pelo provador.
- **Falta validar:** câmera em Android e iPhone (Safari) pelo endereço HTTPS; no computador foi validado só com fotos.

## Lote de armações, giro 360° e provador (14/12/2026)

- **Armações novas:** 33 armações das fotos do dono (IMG_2596–2827) cadastradas em `store.products`/`store.product_variants` (sort 120 a 440, `demo = true`, preços de demonstração na faixa das que já existiam). Nomes suaves de uma palavra (Bruma, Âmbar, Lírio…). Marca no campo `details.brand` quando a etiqueta mostra (D'Lucca, EMS, Bulget). Repetidas das já publicadas (Sumaré, Pinheiros, Lapa, Pompeia, Aurora, Jundiaí, Anastácio) não viraram produto: as fotos novas delas foram só para o giro.
- **Fora do site por ora:** as armações com etiqueta "Ray-Ban" (ISA3346) e "Ana Hickmann" (ISA1306). A referência ISA é a mesma série das armações sem marca do fornecedor, não um código dessas marcas; só publicar com marca se o dono confirmar que são originais (nota de distribuidor autorizado).
- **Fotos:** tratadas por `scripts/tratar_fotos.py` (sem IA: fundo uniformizado por flat-field, contraste suave e nitidez leve; corte quadrado 1000 px). Ficam em `public/produtos/` (o painel do Supabase pedia login). Na página do produto entram só frente, diagonal e laterais; a foto de trás é só do giro.
- **Giro 360°:** `store.product_variants.spin` (frente, diagonal, lado, por dentro, outro lado) e `src/components/Spin360.tsx`, no lugar da foto fixa da seção de destaques. Arrastar gira (a largura toda = uma volta), setas e teclado também; dá uma volta sozinho ao aparecer, salvo `prefers-reduced-motion`.
- **Personalidade:** `store.products.details` (`occasions`, `pairsWith`, `conveys {word, text}`, `brand`), mostrada abaixo do giro.
- **Provador:** escala pela mediana de três medidas (íris, distância entre pupilas, largura do rosto); suavização que segura firme parado e acompanha rápido em movimento; frente com sombra suave e um pouco mais de contraste; hastes que afinam até a orelha (pontos 234/454 do rosto), com contorno e brilho, somem atrás da orelha; a armação desce se a borda de cima passar da sobrancelha. Entraram 13 armações novas e a Pompeia; as 5 antigas perderam a faixa da sombra da prateleira. Testado no computador com fotos de frente; câmera no celular ainda falta.
- **Campanha com o dono como modelo (14/12/2026):** as 7 imagens de `public/campanha/` saíram das selfies reais (IMG_2831, 2832 e 2836), sem gerar nem retocar o rosto. A pessoa é recortada (`scripts/recorte_pessoa.py`, GrabCut com borda refinada) e posta num fundo de estúdio pintado em tons quentes (`scripts/campanha.py`). Nas selfies sem óculos entram armações reais do catálogo pelo mesmo encaixe do provador: Oceano no banner e no celular, Bossa em grau, Eclipse com o clipe polarizado nas de sol. A foto de perfil usa os óculos que o dono estava usando. A camiseta preta foi mantida: trocar a roupa pede um editor de imagem por IA, e o AI Gateway da Vercel só gera imagem com cartão cadastrado. O slogan do banner foi reaproveitado da arte anterior.

## Domínio

Ainda não há. Por enquanto vale o endereço `*.vercel.app`.

## 2026-12-08 · Prazo do Melhor Envio, home de ótica e trocas

- **Cotação do Melhor Envio (PR #2 do Codex):** os arquivos do PR entraram direto na main (o merge pelo botão do GitHub foi bloqueado na sessão do Claude; o PR pode ser fechado). Só consulta o prazo do transporte, sem comprar etiqueta. O frete continua grátis para o cliente.
- **Mudança sobre o PR:** o checkout consulta o prazo sozinho quando o CEP fica completo (em vez do botão), com o estilo do checkout, e soma o prazo das lentes numa previsão total. Sem `MELHOR_ENVIO_TOKEN` e `MELHOR_ENVIO_CEP_ORIGEM` o bloco não aparece. Configuração em `docs/MELHOR_ENVIO.md`.
- **Prazo das lentes:** nenhuma lente promete menos de 5 dias úteis (o dono informou ~5 dias); as opções que diziam 3 a 5 ou 4 a 6 passaram a 5 a 7.
- **Home:** chamada sobre a foto (Ver armações / Provar no rosto), atalhos "compre pelo formato" com contagem do catálogo, vitrine com 8 armações, faixa do provador com a armação recortada real e tipos de lente em linguagem de balcão. Sem fotos novas: a campanha atual continua.
- **Trocas e devoluções (`/trocas`):** só o que a lei garante (arrependimento em 7 dias, art. 49 do CDC; 90 dias para defeito, art. 26). Regras próprias da loja entram só com confirmação do dono.
- **Dados da empresa:** `legalName` e `cnpj` em `src/lib/store.ts`, vazios até o dono informar. Quando preenchidos aparecem no rodapé (Decreto 7.962/2013).
- **Melhor Envio ligado em produção (08/12):** conta real do dono (PF por enquanto, nome "Olhar Fino"), token e e-mail colocados por ele na Vercel; CEP de origem 05073010; caixa estimada 21×17×8 cm e 0,30 kg até medir a embalagem real. Por decisão do dono, só **Loggi Coleta** (`MELHOR_ENVIO_SERVICOS=32`). Com um único serviço a API devolve um objeto em vez de lista; `rankShipping` passou a aceitar os dois formatos. Testado no ar: SP 5 dias, Rio/BH/Curitiba 6, Porto Alegre 7, Recife 9, Manaus 13 dias de transporte. Sem cobertura para um CEP, o checkout diz que a entrega será confirmada pelo WhatsApp.
## Segurança e provador 3D (10/12/2026)

- Revisão de segurança: tabelas do `store` sem acesso anônimo nem de usuário logado (só funções com a chave secreta); funções do painel interno checam o papel na loja; o valor pago é conferido contra o total do pedido; bucket de receitas é privado.
- Limite por conexão nas rotas: checkout 8 tentativas/10 min, frete 40/10 min, consulta de pagamento 300/10 min, webhook 300/min (`src/lib/rate-limit.ts`, em memória por instância).
- Barreira no banco (gatilho `store.online_orders_throttle`): até 6 pedidos do mesmo e-mail/celular em 30 min e 120 pedidos da loja em 10 min.
- Webhook do Mercado Pago confere a assinatura `x-signature` (HMAC-SHA256) quando existir `MP_WEBHOOK_SECRET` na Vercel. Pendente: o dono copiar a "assinatura secreta" do painel de Webhooks do MP para essa variável.
- Cabeçalhos novos: HSTS e uma CSP enxuta (sem plugins, sem iframe de terceiros, formulários só para o próprio site).
- Pendente no Supabase (sistema interno): ligar "Leaked password protection" em Auth.
- Provador: a pose da cabeça agora sai em 3D dos pontos do rosto (eixos dos olhos e testa-queixo). A frente gira para os lados e para cima/baixo, e a haste do lado virado para a câmera aparece ao virar o rosto, na cor das pontas da armação. Testado com fotos de perfil da campanha; câmera de celular ainda a testar.

## 15/12/2026: lentes em 3 níveis, preços das armações, promoção e provador no celular

Backup do site antes destas mudanças: branch `backup-2026-12-15` (main em 639cd86). Os preços anteriores das armações estão em `scripts/sql/precos-2026-12-15.sql`, com o SQL para voltar.

- **Lentes (decisão do dono):** Basic R$ 149,99 (resina comum; grossa em grau alto) + tratamento; Plus · fina R$ 349 + tratamento; Premium · superfina R$ 599 com tratamento incluso; multifocais com o preço de antes e tratamento incluso. "Tratamento incluso" = antirreflexo ou luz azul sem custo; o fotossensível paga a diferença (`treatmentPrice` em `src/lib/lenses.ts`). As opções mono-fina e mono-superfina saíram: carrinho antigo com elas precisa ser refeito.
- **Armações:** grau a R$ 149; sol de marca R$ 349 e sem marca R$ 149 (Supabase, `demo = false`). Promoção: com duas ou mais armações de R$ 149 no pedido, cada uma sai por R$ 99 (`applyFramePromo` em `src/lib/pricing.ts`, aplicada no carrinho e de novo no servidor em `/api/checkout`). Carrinho e checkout avisam e oferecem a segunda armação (`FramePromo`).
- **Abertura da home:** duas fotos, cada uma com versão larga (computador) e 4:5 (celular), por `<picture>`; fotos do dono como retratos de óculos de grau (`scripts/campanha.py`, lote 2).
- **Provador no celular:** o quadro da câmera passou a ser desenhado no mesmo canvas da armação. No iPhone o `<video>` exibido à parte ficava com outro tamanho e a armação aparecia fora do rosto. O vídeo fica invisível (não `display:none`, que pausa a câmera no iOS).
- **Recortes:** `scripts/lapidar_provador.py` tira a linha da prateleira e as sombras finas embaixo do aro, sem mudar o tamanho (as âncoras continuam valendo). Entraram Celeste, Magnólia, Ônix e Lume. Aurora, Avelã, Brisa, Cedro, Cetim, Dália, Horizonte, Íris, Lapa, Névoa, Pétala, Prisma, Sereno e Vila ficaram de fora: o reflexo ou a sombra na foto não se separa da lente. Precisam de uma foto de frente em fundo liso e luz difusa.

## 16/12/2026

- **Cabeçalho:** cápsula de vidro líquido em bordô translúcido (`#4a1f2d`), com a biblioteca [asimov-academy/liquid-glass-skill](https://github.com/asimov-academy/liquid-glass-skill) (MIT, licença em `public/vendor/liquid-glass/LICENSE.txt`). O vidro fica num `<span class="glass">` vazio atrás do conteúdo, para o React nunca mexer nas camadas que a biblioteca injeta. No Chrome/Edge/Android há refração de verdade; no Safari/iPhone a biblioteca cai para vidro fosco. Saiu o aviso "Site em construção" do topo (o de cada produto de demonstração continua, e o site segue fora do Google).
- **Promoção com relógio:** faixa "Armações por R$ 99 comprando duas" na home (abaixo da abertura) e no topo do catálogo, com contagem regressiva; o prazo também aparece no selo da página do produto e no aviso do carrinho/checkout (`src/components/PromoCountdown.tsx`). O relógio conta até `FRAME_PROMO.endsAt` em `src/lib/pricing.ts` (31/12/2026 às 23h59, horário de Brasília) e **não recomeça**: quando a data passa, a faixa some e o desconto deixa de valer no carrinho e no servidor (`framePromoActive`). Para prorrogar, mudar só essa data. Contagem falsa que reinicia seria propaganda enganosa (CDC, art. 37).
- **Provador no iPhone (armação pequena no canto do rosto):** o detector (MediaPipe) recebia o `<video>` direto. No iOS 26 a cópia do quadro da câmera para a GPU chega com orientação/tamanho errados ([tfjs#8733](https://github.com/tensorflow/tfjs/issues/8733), [ml5-next-gen#306](https://github.com/ml5js/ml5-next-gen/pull/306)), e os pontos do rosto saíam encolhidos num canto. Agora o quadro é desenhado antes num canvas 2D (lado maior até 640 px) e o detector lê esse canvas; também detecta de novo a cada 80 ms mesmo se o `currentTime` do vídeo não andar (`src/components/tryon/TryOn.tsx`). Testado no Chromium com câmera simulada em retrato; **falta testar num iPhone de verdade**.
- **Carrinho e checkout largos no celular:** com uma armação da promoção no carrinho, a faixa "Leve a segunda armação" (8 armações que rolam de lado) esticava a coluna para ~1.200 px e a página inteira rolava de lado. Correção em `FramePromo.module.css` (`.options` com `width: 0; min-width: 100%`) e colunas `minmax(0, 1fr)` no carrinho e no checkout. Com lentes de grau havia um segundo caso: o campo "Foto da receita" (fieldset com campo de arquivo nativo) deixava o checkout com 434 px; o fieldset, o rótulo e as colunas do checkout passaram a `minmax(0, 1fr)` e o campo a `width: 100%`. Conferido: largura da página = largura da tela (390 px) com 1 e 2 armações e com lentes + receita.
- **Divulgação:** relatório de criativos e campanha e vídeo de demonstração de ~35 s (9:16, narração por IA com legenda) feitos fora do repositório e entregues ao dono. Antes de anunciar: preencher CNPJ, razão social e endereço em `src/lib/store.ts` (Decreto 7.962/2013) e nunca anunciar "exame de vista".
- **Armação de teste com lentes grátis:** `produto-teste-1-real` (R$ 1,00) cobra R$ 0 nas lentes, no carrinho e no servidor (`freeLenses` em `src/lib/pricing.ts`), para o dono testar a compra de ponta a ponta. Teste feito no Pix em 16/12: pagamento, receita e foto da armação chegaram ao interno.
- **Etiqueta do Melhor Envio pelo interno:** botão em Pedidos online → Detalhes → Envio (componente `OrderShippingLabel.tsx` no repositório do interno), rota `/api/etiqueta` aqui, coluna `store.online_orders.shipping` e funções `store_label_order`/`store_label_save` (`scripts/sql/etiqueta-2026-12-16.sql`). Checkout passou a pedir CPF (exigido pelo Melhor Envio). Detalhes, variáveis e o limite da Loggi sem nota fiscal em `docs/MELHOR_ENVIO.md`. **Falta:** token novo com permissão de compra e o CPF/CNPJ do remetente na Vercel; primeira etiqueta real ainda não comprada.
  - Atualização (mesmo dia): token novo e documento do remetente na Vercel; primeira etiqueta comprada pelo painel (Loggi Express, SP→SP, com DC-e, sem nota fiscal: a Loggi aceitou). O painel explica onde postar cada modalidade (só a Loggi Coleta busca na loja). O Melhor Envio recusa quando o CPF do cliente é igual ao do remetente.
- **Provador com as fotos corrigidas:** o dono mandou 46 frentes já recortadas (PNG, lente vazada; nas de sol, a cor da lente semitransparente). 39 viraram o recorte do provador (`scripts/provador_lote.py`: corte no contorno, 900 px, âncora no centro do vão de cada lente; a Jundiaí, sem aro, pela lente colorida). Agora 42 armações no provador (antes 24). Ficaram de fora: as variações de cor (Lírio azul/cinza, Pétala rosé: o provador usa uma imagem por produto), a foto com o clip da Eclipse e 3 armações que não estão no catálogo (IMG_2732 gatinho de metal fino, IMG_2811 redondo cristal, IMG_2824 solar rosé). Perdizes, Barão e Vila Romana seguem com o recorte antigo; Vila (marinho) e Violeta seguem sem provador. Conferido no site no ar com uma foto: as 42 encaixam nos olhos, sem erro no console (a foto de teste já tinha óculos, então falta conferir num rosto sem óculos).

## 17/12/2026 — Oferta de duas armações

- Na página inicial e no catálogo, o banner mostra Barão e Canela, o total de R$ 198 pelo par, o preço original de R$ 298 e a economia de R$ 100. As imagens são ilustrativas. A regra continua valendo para duas ou mais armações de R$ 149, a R$ 99 cada, com lentes à parte. O botão leva à grade do catálogo.
- Por pedido do dono, o prazo ficou mais curto e só o cronômetro aparece na loja. O encerramento escolhido foi 23/12/2026 às 23h59 no horário de Brasília, oito dias antes do anterior. A fonte única é `FRAME_PROMO.endsAt` em `src/lib/pricing.ts`. O relógio não reinicia. Ao vencer, produto, carrinho e checkout também atualizam sem recarregar a página.
- Validação local com build de produção e relógio simulado. A dupla passou de R$ 198 para R$ 298 no carrinho e no checkout. Conferidos o fim da oferta com a página já aberta, a abertura após o prazo e o layout de 320 a 1579 px. Se houver anúncios com o prazo antigo, ajustar a veiculação.

## 17/12/2026 — Provador: armação pequena e deslocada no iPhone (Aurora)

- Cliente viu a Aurora minúscula, acima da sobrancelha, no canto. Diagnóstico externo (sem acesso ao iPhone): a posição era calculada nas unidades do recorte (ex.: 900 × 323), mas o `drawImage` final não dizia o tamanho, e o navegador usava a dimensão intrínseca da imagem. Se ela vier menor (hipótese: bug 325301 do WebKit, em que a miniatura da mesma URL vira a dimensão em cache), a armação sai 1/4 e vai para o canto. A causa no aparelho não foi confirmada.
- Correção: `drawFront` em `src/lib/tryon.ts` desenha sempre no tamanho do recorte de referência (`asset.width × asset.height`), na câmera e na foto. A pose, a escala e as hastes ficaram iguais. `imageReady` evita desenhar imagem quebrada (`complete` é true também em erro de rede, e o `drawImage` de imagem quebrada pode parar a câmera).
- Teste de regressão `tests/provador-desenho.test.mjs` (`node --test tests/`): para as 42 armações, com a imagem a 1/4, 1/2, 1× e 2×, o desenho mantém o tamanho (erro < 1%) e o centro (≤ 1 px). Conferido no navegador local, modo foto, com a armação forçada a 1/4: antes saía 225 px e no canto, depois 900 px e no lugar certo.
- **Falta conferir num iPhone real:** nitidez (a correção devolve tamanho e posição, mas não recupera detalhe se o navegador entregar mesmo uma imagem reduzida) e se o erro volta. Se ficar borrado, o próximo passo é servir a imagem do provador numa URL diferente da miniatura.
- **Site aberto ao Google (mesmo dia):** o `noindex` do layout saiu, porque o catálogo já é o real do Supabase e a campanha do Facebook já manda visitas. Entraram `src/app/robots.ts` (carrinho, checkout, pedido e API fora) e `src/app/sitemap.ts` (páginas fixas e só os produtos que não são de teste). Conferido localmente: `robots.txt` e `sitemap.xml` respondem e a página sai com `index, follow`. **Falta:** cadastrar o domínio no Google Search Console e enviar o sitemap (precisa da conta Google do dono). Ainda aparecem no ar o "Produto teste" de R$ 1,00 no catálogo e "Versão de demonstração" no rodapé.

## 17/12/2026 — Funil de vendas, pixel da Meta e lead do checkout abandonado

- **Funil próprio (sempre ligado, anônimo):** cada etapa vai para `/api/t` e fica em `store.site_events` (Supabase, `scripts/sql/funil-leads-2026-12-17.sql`): page_view, view_product, tryon_start, add_to_cart, view_cart, begin_checkout, lead, submit_checkout, order_created, purchase e whatsapp_click. A sessão é um código aleatório em `sessionStorage` (sem cookie, sem IP, sem dado pessoal); a origem (UTM, fbclid, gclid ou site de referência) é a do primeiro clique da sessão. Robôs não contam. Eventos com mais de 180 dias são apagados sozinhos. Regras puras em `src/lib/tracking-rules.ts`, cliente em `src/lib/analytics.ts`.
- **Pixel da Meta:** `src/components/Analytics.tsx` só carrega o pixel com `NEXT_PUBLIC_META_PIXEL_ID` e depois que a pessoa aceita no aviso de cookies (LGPD). Sem o id, nem o aviso aparece. Mapa de eventos: ViewContent, AddToCart, InitiateCheckout, Lead, AddPaymentInfo, Purchase (eventID = número do pedido, uma vez por pedido), Contact (WhatsApp) e personalizados ProvadorVirtual, VerCarrinho, PedidoCriado. **A conta de anúncios ainda não tem pixel:** criar no Gerenciador de Eventos e pôr o id na Vercel.
- **API de Conversões:** `src/lib/meta-capi.ts` manda o Lead pelo servidor (celular, e-mail e primeiro nome em SHA-256, fbp/fbc, IP e navegador), com o mesmo event_id do navegador para não contar em dobro, só para quem aceitou os cookies. Liga sozinha quando existirem `NEXT_PUBLIC_META_PIXEL_ID` e `META_CAPI_TOKEN` (token gerado pelo dono no Gerenciador de Eventos; nunca no código).
- **Lead do checkout:** com nome e celular válidos, o checkout grava (1,2 s depois de parar de digitar) nome, celular, e-mail, itens, total, etapa e origem em `store.checkout_leads`. Aviso no próprio formulário e caixa "Prefiro não ser chamado(a)", que apaga o lead na hora. Ao gerar o pedido, o lead vira "convertido". Sem compra, some em 30 dias. Base legal: legítimo interesse com aviso claro e opção de saída; recomendável o advogado revisar a página `/privacidade`, que foi atualizada.
- **Painel `/equipe`:** login com o e-mail e a senha do sistema interno (Supabase Auth; o papel gerente ou atendente é conferido em `store_staff_panel`). Mostra o funil com a porcentagem de cada passagem e a maior perda (com a dica do que costuma resolver), origens/campanhas, armações mais vistas, dia a dia, pedidos e receita, e a lista de leads com o botão "Chamar no WhatsApp" (mensagem pronta, sem promessa) e Descartar. Fora do Google (`noindex` e `robots.txt`). Variáveis públicas criadas na Vercel: `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
- **Validação:** `node --test tests/` (13 testes, incluindo `tests/funil.test.mjs`), `tsc` sem erros, funções do banco testadas numa transação desfeita. No navegador local: eventos de página e produto respondem 204, o lead dispara uma vez e a caixa de recusa manda a exclusão.
- **Atenção (Meta, 2025–2026):** sites que a Meta classifica como saúde podem ter eventos de fundo de funil (Purchase, Lead, AddToCart) bloqueados para otimização. Conferir no Gerenciador de Eventos se a ótica foi classificada assim; se for, otimizar campanhas por eventos personalizados ou visitas e usar o painel próprio para medir as vendas.
- **Caixa de recusa retirada (mesmo dia, pedido do dono):** o checkout não tem mais "Prefiro não ser chamado(a)". Fica o aviso no formulário e, em `/privacidade`, a orientação de pedir para não ser chamado respondendo a conversa ou pelo WhatsApp da loja (a equipe usa Descartar no `/equipe`). O caminho `optout` da `/api/lead` continua no código, sem uso na tela.

## 17/12/2026 — Fotos quebradas: cota de imagens da Vercel

- O dono viu fotos de armação quebradas no celular (ex.: Sumaré, fotos 2 e 3). Os arquivos estavam no ar (200), mas o otimizador do Next na Vercel (`/_next/image`) respondia **402 OPTIMIZED_IMAGE_REQUEST_PAYMENT_REQUIRED**: acabou a cota grátis de otimização do plano. Só apareciam as que já estavam em cache.
- Correção: `images.unoptimized: true` em `next.config.ts`. As fotos saem direto de `public/` (produtos até ~175 KB; campanha em WebP de 300 a 510 KB). O ganho de peso que a otimização dava na campanha (~35 KB no celular) fica perdido até a cota voltar ou o plano mudar; para voltar, basta tirar a linha.

## 17/12/2026 — Tempo na página e rolagem

- Motivo: as primeiras visitas da campanha nova (Facebook/Instagram, otimizada para visualização da página) entravam na página inicial e saíam sem clicar em nada; não dava para saber se olhavam 2 s ou 1 min.
- Dois eventos novos no funil anônimo: `page_time` (segundos com a página na tela, sem contar o tempo em outra aba ou app; até 3600) e `scroll` (quanto da página a pessoa viu, 0 a 100%). Saem aos 5, 15, 30, 60, 120 e 300 s, ao esconder a página e ao trocar de página, só quando o número cresce. Não vão para o pixel da Meta. Código em `src/components/Analytics.tsx`; limites em `parseTrack`.
- Banco (`scripts/sql/engajamento-2026-12-17.sql`, aplicado): a checagem de `store.site_events.event` aceita os dois; `store_staff_panel` passou a separar as origens também por `utm_content` (o vídeo do anúncio), com tempo mediano e quantas viram metade da página, e devolve as 40 últimas visitas (origem, vídeo, aparelho, página de entrada, páginas, tempo, rolagem e até onde foi).
- `/equipe`: colunas Tempo e Rolou ½ em "De onde vêm" e o quadro "Últimas visitas".
- Validação: `node --test tests/` (14 testes), `tsc` sem erros; no navegador local, rolar metade da home e ir ao catálogo gerou `page_time` e `scroll` da home (61%) antes do `page_view` do catálogo.

## 17/12/2026 — Dados do site na Prospecção do sistema interno

- Pedido do Marcos: tudo o que o `/equipe` mostra também na tela Prospecção do interno (`Markaoo/olhar-fino-loja-fisica`).
- Banco (migração `site_prospecting`, aplicada; arquivo `olhar-fino/supabase/migrations/20261217170237_site_prospecting.sql` no interno): `public.online_site_panel(p_days)` e `public.online_site_lead_status(p_lead, p_status)`, para usuário logado com papel gerente ou atendente na loja de `store.config.shop_id`; anônimo não executa. Elas só repassam para `store_staff_panel` e `store_lead_status`, então o `/equipe` e o interno mostram os mesmos números.
- Interno: `olhar-fino/src/SiteProspects.tsx`, aberto no topo de `Prospecting.tsx`. Leads do checkout que pararam (carrinho, etapa, origem, mensagem pronta sem promessa, botão do WhatsApp que marca como contatado, Descartar/Reabrir, "Abrir perfil" quando o telefone já está no cadastro de clientes), funil, origens por vídeo com tempo e rolagem e as últimas visitas. Período de 1, 7, 30 ou 90 dias.
- Validação: SQL simulando gerente (devolveu os 8 blocos, 15 visitas) e anônimo (permissão negada); `tsc` estrito do componente com tipos de apoio; build da Vercel do interno pronto; tela conferida logado no interno. O lint (oxlint) não rodou localmente; roda no GitHub Actions do interno.

## 17/12/2026 — Anúncios para o catálogo e catálogo enxuto no celular

- Dados do dia: de 49 visitas do Facebook que caíam na home, só 1 chegou a uma armação. Os 5 anúncios da campanha `120250844316610677` passaram a levar para `/catalogo` (criativos novos, mesmo vídeo e texto; `utm_campaign=v7_catalogo`, antes `v7_teste`). Ao trocar o criativo, robôs de revisão do Meta abrem a página em rajada (rolagem fixa de 55/58/95/100% e sem `page_time`); não contar essas sessões.
- Ordem do catálogo e dos destaques da home via `store.products.sort` (sem deploy): Prisma, Ônix, Magnólia, Lapa, Sereno, Barão (as mais abertas pelo anúncio e as parecidas com as dos vídeos), depois Dália, Pompeia, Perdizes, Sumaré, Âmbar e Bruma. O resto segue a ordem antiga. `produto-teste-1-real` despublicado (continua no banco).
- `src/app/catalogo/page.tsx`: a faixa grande da promoção deu lugar a uma linha com preço e relógio (`PromoTimer`); saíram o texto de apresentação e o sobretítulo; título "Armações". No celular as duas primeiras armações já aparecem na primeira tela. Editado direto no GitHub (disco local cheio); build da Vercel pronta e conferida em 375 px.

## 18/12/2026 — Cupom de primeira compra (PRIMEIRACOMPRA, 10%)

- Pedido do dono: cupom de primeira compra para os anúncios de fechamento. Código `PRIMEIRACOMPRA`, **10% no pedido inteiro**, por cima da promoção das armações (ex.: 2 armações de R$ 198,00 saem por R$ 178,20).
- Regra em `src/lib/coupon.ts` (mesma conta no navegador e no servidor). O checkout tem o campo "Cupom de desconto" no resumo e aceita o link com `?cupom=PRIMEIRACOMPRA` em qualquer página (fica guardado na sessão por `visitSource` em `src/lib/analytics.ts` e chega aplicado no checkout). O código ignora maiúsculas, espaços e acentos.
- Primeira compra conferida no servidor (`/api/checkout`) pela função `store_coupon_first_purchase(email, cpf, celular)`: se já existe pedido **pago** na loja online com o mesmo e-mail, CPF ou celular, o cupom é recusado com a mensagem "vale só para a primeira compra". Pedidos da loja física não contam.
- O desconto é espalhado entre os itens (proporcional; centavos que sobram no último), para a soma dos itens bater com o valor cobrado no Pix e no Mercado Pago. O cupom fica no histórico do pedido (evento `pedido_criado`, campo `cupom` com código, % e valor descontado). Nenhuma tabela mudou; migração `store_cupom_primeira_compra` (arquivo `scripts/sql/cupom-2026-12-18.sql`), aplicada.
- Validação: `tsc` sem erros; no `npm run dev`, checkout com 2 armações: R$ 198,00 sem cupom, R$ 178,20 com cupom, código inexistente recusado (422). No banco, a função devolveu `true` para dados novos e `false` para um celular com pedido pago. Para desativar: trocar `percent` ou o código em `src/lib/coupon.ts`.

## 19/12/2026 — Eventos da Meta pelo servidor (API de Conversões)

- Problema: a campanha de vendas otimiza por `ViewContent`, mas o pixel só carrega para quem clica em "Aceitar" e quase ninguém aceita. Em 19/12 o pixel registrou 1 ViewContent para ~90 cliques e a Meta parou de gastar (R$ 23 na primeira hora, ~R$ 0,30/h depois).
- Decisão do dono: mandar os eventos pela API de Conversões. Base legal: interesse legítimo (LGPD art. 7º, IX), com recusa respeitada. **Quem clica em "Recusar" não manda nada**, nem pelo navegador nem pelo servidor; quem não respondeu ao aviso passa a mandar pelo servidor; quem aceitou manda pelos dois, com o mesmo `event_id` (a Meta descarta a cópia).
- Como funciona: `track()` (`src/lib/analytics.ts`) põe no corpo do `/api/t` a parte `meta` (id do evento, página, `_fbp`/`_fbc`). Sem cookie `_fbc`, usa o `fbclid` do link do anúncio, guardado na aba (`sessionStorage`, chave `olharfino:fbc`, formato `fb.1.<ms>.<fbclid>`). O `/api/t` confere com `parseMeta` (`src/lib/tracking-rules.ts`) e repassa com `sendServerEvent` (`src/lib/meta-capi.ts`) depois de responder (`after`). O PageView agora também passa por `track("page_view")` (o pixel não manda mais o PageView sozinho no `init`). O Lead continua pela `/api/lead` (com celular, e-mail e nome em hash), agora também para quem não respondeu ao aviso.
- Vão para a Meta: IP, navegador, página, código do clique e, no checkout, contato em hash. O funil próprio no banco continua anônimo, sem IP.
- Aviso de cookies: "Usamos cookies e medimos os anúncios com a Meta. Você aceita? Saiba mais". `/privacidade` reescrita na parte "Medição do site".
- **Depende do `META_CAPI_TOKEN` na Vercel** (Gerenciador de Eventos → pixel "Olhar Fino - Site" → Configurações → API de Conversões → Gerar token). Sem ele, nada vai pelo servidor e o resto funciona como antes.
- Conferido em 19/12/2026 no Gerenciador de Eventos: integração "API de Conversões • Pixel da Meta", PageView e Ver conteúdo chegando por "Várias" (navegador e servidor).

## 19/12/2026 — Identificação do navegador (fbp) desde a primeira visita

- Problema: a Meta avisou "baixa cobertura de fbp" na API de Conversões. O `_fbp` só existe depois que o pixel carrega (quem aceitou), então quem não respondeu ao aviso ia para o servidor sem fbp.
- Solução (`src/lib/analytics.ts`): `browserId()` usa o cookie `_fbp` quando existe; senão cria uma identificação no mesmo formato (`fb.1.<ms>.<10 dígitos>`) e guarda no `localStorage` (`olharfino:fbp`), sem gravar cookie. Quando a pessoa aceita e o pixel carrega, `seedFbpCookie()` grava essa identificação como cookie `_fbp` (domínio `.oticasolharfino.com.br`, 90 dias) antes do `init`, e o pixel passa a usar a mesma (navegador e servidor casam). Quem clica em "Recusar" não manda nada e a identificação guardada é apagada.
- Validado no `next dev`: na primeira visita, sem resposta ao aviso, o `/api/t` do `page_view` sai com `meta.fbp` no formato aceito por `parseMeta`. `tsc` e `next build` ok.

## 20/12/2026 — Sem aviso de cookies (decisão do dono)

- O dono pediu para o site deixar de perguntar sobre cookies. `src/components/Analytics.tsx` não mostra mais o aviso: o pixel da Meta carrega para todo mundo e o checkout manda os dados embaralhados para a API de Conversões de quem não recusou.
- Quem clicou em "Recusar" no aviso antigo continua fora (a escolha `nao` segue guardada no navegador e é respeitada pelo pixel, pelo `/api/t` e pelo checkout).
- `/privacidade` atualizada: explica o pixel e como não ser medido (bloquear cookies de terceiros, navegação anônima ou pedir pelo WhatsApp).
- `Analytics.module.css` ficou sem uso (não apagado).
- Validado: `tsc`, testes (15/15) e `next build` ok.
## 20/12/2026 — Cupom DUPLA99 e página do produto voltada para a compra (decisão do dono)

- **Regra (dono):** dois óculos de grau, as duas armações por R$ 99 (R$ 49,50 cada). Só armações de R$ 149 com lente de grau (`config.use === "grau"`). Armação sozinha, lente sem grau, leitura pronta, óculos de sol e a armação de teste ficam de fora. As lentes seguem com preço normal. Um cupom por pedido (não soma com PRIMEIRACOMPRA). Sem data de fim no código: o dono avisa quando encerrar.
- **Código:** `src/lib/coupon.ts` (`PAIR_COUPON`, `pairEligible`, `applyCoupon`), usado igual no navegador (`CheckoutForm`) e no servidor (`/api/checkout`, que recusa com 422 se o carrinho não se encaixa). O pedido guarda `coupon {code: "DUPLA99", percent: 0, discount_cents, subtotal_before_cents}`; as RPCs do banco já aceitavam o campo, sem mudança no Supabase.
- **Cupom sozinho:** o link do anúncio (`?cupom=DUPLA99`) guarda o cupom na aba. Sem link, o checkout aplica o DUPLA99 sozinho quando há 2 óculos de grau no carrinho e escolhe o cupom que dá mais desconto, enquanto a pessoa não mexe no campo.
- **Página do produto (armações de grau de R$ 149):** faixa "Cupom DUPLA99" no topo com o botão "Usar cupom"; preço com R$ 149 riscado e R$ 49,50; linha "óculos de grau completo a partir de R$ 199,49 · até 12x · frete grátis"; barra fixa de compra no celular quando o botão principal sai da tela (o botão do WhatsApp sobe para não cobrir).
- **Carrinho e checkout:** com 1 óculos de grau, oferece o segundo com as armações sugeridas; com 2 ou mais, mostra o cupom aplicado.
- **Por quê:** campanha de vendas com 392 sessões e 0 "colocar no carrinho". Mediana de 6 s na página, rolagem mediana de 12%, preço grande (R$ 149) diferente do anúncio e botão de compra abaixo da dobra. A pesquisa nas óticas online (Zenni, Lenskart, Zerezes, GlassesUSA, Firmoo, Diniz, eotica) mostrou preço do óculos completo perto do topo, promoção de 2 pares com código curto ou aplicada sozinha e parcelamento ao lado do preço.
- **Validado:** `tsc`, `node --test tests/` (21 testes, 6 novos em `tests/cupom.test.mjs`), `npm run build`. Teste no navegador local em tela de celular: com 2 óculos de grau, total = 2 × (R$ 49,50 + lente); com 1 óculos de grau, aparece o aviso e a oferta do segundo.
- **Pendente (pesquisa):** "enviar receita depois" como opção padrão; escolha de lentes em 1 tela; faixa de confiança com avaliações do Google; página própria da oferta de 2 óculos.
## 20/12/2026 — Oferta R$ 49 com relógio de 20 minutos; DUPLA99 fora do ar (decisão do dono)

- O dono achou o DUPLA99 confuso: o cupom saiu da lista (`COUPONS` em `src/lib/coupon.ts`) e a faixa dele saiu da página do produto. O código ficou para voltar fácil.
- Nova oferta: armações selecionadas de R$ 149 por R$ 49, **só com lente de grau** (`src/lib/promo49.ts`, lista em `PROMO49_SLUGS`). Começou com as 34 armações de grau de R$ 149, menos Pétala, Avelã, Íris (as mais vistas) e Eclipse (clip polarizado). Para mudar, edite a lista.
- Página `/oferta` (fora do Google e do mapa do site): mostra só as armações da oferta, com preço riscado, e um cronômetro de 20 minutos que fica preso no topo.
- O relógio é por pessoa e fica num cookie `of_p49` assinado pelo servidor (`src/lib/promo49-token.ts`, chave derivada de `PROMO_SECRET` ou da chave secreta do Supabase). F5, fechar e voltar ou limpar o armazenamento do site não recomeçam a contagem. Quando acaba, a página avisa e o preço volta ao normal no produto, no carrinho e no checkout.
- O servidor (`/api/checkout`) só dá o R$ 49 se o cookie mostrar que o relógio ainda corre (folga de 2 minutos para o envio). Testado: com o cookie R$ 218,89, sem ele R$ 318,89 (Lapa + Basic + antirreflexo).
- A oferta não soma com a promoção "leve duas" nem com cupom (PRIMEIRACOMPRA não desconta item da oferta).
- Checkout: o celular (WhatsApp) virou o primeiro campo, antes do nome; o foco de erro segue a mesma ordem.
- Validação: `tsc`, 26 testes (`tests/oferta49.test.mjs` novo), `next build`, teste no navegador (celular).

## 22/12/2026 — Ajustes do relatório de QA (loja)

- Lentes que cobram tratamento (Basic, Plus e leitura) ganharam a opção "Sem tratamento", por último e sem custo: a Basic de R$ 149,99 anunciada agora fecha nesse valor. Premium e multifocal não mudam (tratamento incluso). Para tirar, use só `treatments` em `treatmentOptions` (`src/lib/lenses.ts`).
- Etapa da receita: saiu o aviso de que a foto pelo site "entra numa próxima etapa". O resumo diz "foto, no checkout ou pelo WhatsApp" (vale com ou sem a foto anexada, porque vai gravado no pedido).
- Checkout: o convite para a segunda armação foi para depois do botão de pagar. Avisos de desconto aplicado e o relógio da oferta R$ 49 seguem no topo. O celular (WhatsApp) continua sendo o primeiro campo (dono).
- Botão fixo do WhatsApp só com o ícone; rodapé sem "Versão de demonstração"; a faixa "leve duas" avisa que vale nas armações de R$ 149.
- Segurança, privacidade e pixel: sem mudança, por decisão do dono.
- Oferta R$ 49 (20/12, faltava registrar): topo da página mais curto, aviso de tempo esgotado legível no modo noturno e resposta antiga do servidor não apaga mais o relógio (`src/lib/usePromo49.ts`).

## 27/12/2026 — Google, mapas e buscas

- **Situação encontrada:** a loja já está no Google Maps (5,0, 36 avaliações) e o Perfil da Empresa é da conta do dono, verificado. O site já estava no Google, mas com títulos que não dizem nada ("Catálogo", "Íris") e fora dos primeiros resultados para "ótica na lapa sp".
- **Páginas novas:** `/oculos-de-grau`, `/oculos-de-sol` (o `?categoria=` do catálogo continua funcionando, mas para o Google é a mesma página) e `/otica-na-lapa`, com endereço, horário e rota no Google Maps, Waze e Apple Maps. Menu, rodapé e home apontam para elas.
- **Títulos e endereço oficial (canonical)** nas páginas públicas (a de privacidade não foi mexida, a pedido do dono); o produto agora diz o que é ("Íris: armação de grau gatinho ...").
- **Dados estruturados** em `src/lib/seo.ts`: loja (CEP, ponto no mapa, horário), produto (preço e disponibilidade do catálogo; peça `demo` fica de fora) e caminho da página. As avaliações do Google não entram: o Google não aceita nota publicada pela própria loja.
- **Horário e ponto no mapa** ficam em `src/lib/store.ts`, copiados do Perfil da Empresa em 27/12/2026. Mudou lá, mude aqui. Feriado se ajusta só no Google.
- **Exame de vista, lentes de contato, garantia e estacionamento** não aparecem na página da loja: dependem da confirmação do dono.
- **Search Console:** verificação pelo arquivo `public/googlec5e98ea5a1661a45.html`. Não apagar.
- **Guia de lentes sem preços** (pedido do dono, 22/12/2026): é informativo e os preços podem mudar.

## 27/12/2026 — Aparecer no ChatGPT e em outras IAs

- **O que conta de verdade:** a OpenAI só pede que o robô `OAI-SearchBot` possa entrar no site. Ele já podia; agora está escrito pelo nome em `src/app/robots.ts`, junto com os da Anthropic e da Perplexity. Carrinho, checkout, pedido, API e equipe continuam fechados para todos. Os robôs de treino (`GPTBot`, `ClaudeBot`) também estão liberados; para fechar, tire da lista e crie uma regra só para eles.
- **`/llms.txt`** (`src/app/llms.txt/route.ts`): resumo da loja com endereço, horário, compra online e as armações à venda com preço, lido do catálogo. É um padrão proposto, não uma exigência: o Google diz que não usa e a OpenAI não o pede.
- **Página nova `/comprar-oculos-online`:** passo a passo para quem compra de qualquer lugar do Brasil. Sem prazo de entrega nem garantia.
- **Dados estruturados:** o produto informa frete grátis no Brasil e os 7 dias de arrependimento da lei; a loja informa que atende o Brasil; `/duvidas` leva as perguntas e respostas.
- **Mapa do site** com as fotos dos produtos e a página nova.
- **IndexNow** (avisa Bing e outros): a chave é pública e fica em `public/1d957643549746d094a716c91fac57b4.txt`. Não apagar.
- **Sem garantia de posição:** nenhuma IA garante que a loja apareça. Avaliações e citações em outros sites pesam e não dependem do código.
