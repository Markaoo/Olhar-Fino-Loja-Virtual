# Óticas Olhar Fino — loja online

Projeto público para clientes da Óticas Olhar Fino.

## Contexto para desenvolvimento

- [Loja, identidade, decisões e funcionamento do sistema interno](docs/CONTEXTO_OLHAR_FINO.md).
- [Pedidos online: o que está implementado (banco, site e sistema interno)](docs/PEDIDOS_ONLINE.md).
- [Contrato proposto para pedidos da loja virtual chegarem ao interno](docs/INTEGRACAO_PEDIDOS.md).
- [Decisões técnicas desta versão](docs/DECISOES.md).

O sistema interno (`Markaoo/olhar-fino-loja-fisica`) continua responsável pela operação comercial. Desde 06/12/2026 os pedidos da loja virtual são gravados no schema `store` do mesmo Supabase e aparecem na página **Pedidos online** do sistema interno. Transformar o pedido em cliente, orçamento e venda (sem lançar duas vezes) e baixar estoque ainda é feito à mão pela equipe.

## Estado atual

Em 06/12/2026 a main passou a ter esta versão em Next.js, por decisão do dono. Ela substitui a primeira interface Vite (PR #1), que segue no histórico do Git. O provador manual por câmera daquela versão não foi trazido: o provador fica para a última etapa.

Funcionalidades implementadas, com dados **de demonstração**:

| Funcionalidade | Estado |
|---|---|
| Home com ilustrações da marca (cenas na natureza com "Olhar Fino"), destaques, como funciona e a loja | Pronta, validada (desktop e celular). Ilustrações em SVG, **não são fotos de produto** |
| Navegação responsiva, rodapé, faixa de confiança e botão fixo do WhatsApp | Pronta, validada |
| Catálogo com busca, filtros (tipo, formato, material, estilo, preço) e ordenação, salvos na URL | Pronto, validado com dados de demonstração |
| Página de produto com cores, qualidades do material e do formato, serviços da loja e disponibilidade | Pronta, validada com dados de demonstração |
| Logo em vetor (cabeçalho e ícone da aba) | Pronto, redesenhado a partir do logo enviado |
| Escolha de lentes em etapas (com grau, sem grau, leitura, só armação; multifocal com campo de visão; tratamentos; receita digitada com validação), com "saiba mais" interativo em cada etapa | Pronta, validada no navegador. **Preços de lente provisórios** |
| Guia de lentes `/lentes`: comparador de espessura pelo grau, zonas do multifocal, simulador de tratamentos (antirreflexo, filtro azul, fotossensível) e "como ler a receita" | Pronto, validado (desktop e celular) |
| Carrinho salvo no navegador | Pronto, validado |
| Checkout: dados e endereço (obrigatório, preenchido pelo CEP via ViaCEP), Pix ou cartão. Só entrega em casa, frete grátis para todo o Brasil (decisão do dono, 07/12/2026) | Pronto, validado. Envio pelo Melhor Envio com coleta da Loggi, etiqueta comprada no painel (ver `docs/DECISOES.md`) |
| Pix: QR Code e copia e cola na tela, conferência automática do pagamento | Testado com token de teste do Mercado Pago (07/12/2026): aprovado pelo webhook |
| Cartão: ambiente seguro do Mercado Pago (Checkout Pro), até 12x | Página do Mercado Pago abre com token de teste; falta concluir um pagamento de teste |
| Página do pedido `/pedido/[ref]`: situação do pagamento, resumo e envio da receita/pedido pelo WhatsApp | Pronta, validada em modo demonstração |
| Dúvidas frequentes `/duvidas` e Privacidade `/privacidade` | Prontas. **Privacidade é rascunho para revisão do dono** |
| Armações reais com fotos padronizadas (11 modelos, 19 fotos) | Prontas, validadas. **Nomes, preços e estoque provisórios**; algumas medidas a confirmar. |
| Produtos no Supabase (`store.products`, fotos no bucket `produtos`) | Pronto (07/12/2026), testado em produção: mudança no banco aparece no site em até 1 minuto. **Preços ainda provisórios**; falta tela de cadastro no interno e ligar ao estoque. Ver `docs/DECISOES.md` |
| Pedidos gravados no banco e mostrados no sistema interno | Banco e tela "Pedidos online" prontos (06/12/2026), testados no banco com dados fictícios. **O site só grava quando `SUPABASE_URL` e `SUPABASE_SECRET_KEY` estiverem na Vercel** e o Mercado Pago estiver ligado. Ver `docs/PEDIDOS_ONLINE.md` |
| Converter pedido online em venda do sistema interno, reservar estoque | Pendente (próxima etapa) |
| Prazo do transporte no checkout pelo Melhor Envio (`/api/frete`, consulta sozinho pelo CEP) | Pronto no código; liga quando o token e o CEP de origem estiverem na Vercel (`docs/MELHOR_ENVIO.md`) |
| Página de trocas e devoluções (`/trocas`), dados da empresa no rodapé | Pronto; CNPJ e razão social a preencher em `src/lib/store.ts` |
| Envio de foto/PDF da receita pelo site, etiqueta automática pela API do Melhor Envio | Pendente (hoje: receita pelo WhatsApp, etiqueta no painel) |
| Provador virtual `/provador` (câmera ou foto, rosto acompanhado no próprio aparelho) e botão "Provar no rosto" no produto | Primeira versão (06/12/2026) com 6 armações. Validado no computador com fotos. **Falta testar a câmera em Android e iPhone** |
| Modo noturno (segue o sistema; botão no cabeçalho) | Pronto, validado |

O site está com `noindex` enquanto os dados forem de demonstração.

## Como rodar

Requer Node.js 20.9 ou mais novo.

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # build de produção (também confere os tipos)
```

Sem variáveis de ambiente, o checkout roda em **modo demonstração**: nada é cobrado nem gravado, e a página do pedido mostra o fluxo completo com um QR Code de exemplo.

## Ligar o Mercado Pago

As credenciais ficam só nas variáveis de ambiente do servidor (Vercel → Settings → Environment Variables, ou `.env.local` no computador). Nunca no código nem no repositório.

| Variável | O que é |
|---|---|
| `MP_ACCESS_TOKEN` | Access Token do Mercado Pago (Suas integrações → sua aplicação → Credenciais). Use o **de teste** primeiro |
| `SITE_URL` | Endereço público do site, ex.: `https://olhar-fino.vercel.app`. Usado na volta do cartão e no webhook |

Webhook (painel do Mercado Pago → Suas integrações → Webhooks):

- URL: `https://<site>/api/webhooks/mercadopago`
- Eventos: **Pagamentos** e **Order (Mercado Pago)**

O aviso do webhook nunca é usado como verdade: o site só lê o id e consulta a situação real na API com o próprio token.

Teste com o token de teste:

- **Pix:** no checkout, use o primeiro nome `APRO` para o pagamento ser aprovado automaticamente.
- **Cartão:** Mastercard de teste `5031 4332 1540 6351` ou Visa `4235 6477 2802 5682`, CVV `123`, validade `11/30`, nome do titular `APRO`.

Em `localhost` o cartão volta para o site só pelo botão do Mercado Pago (o retorno automático e o webhook exigem HTTPS). O Pix funciona normalmente.

## Ligar a gravação dos pedidos (Supabase)

| Variável | O que é |
|---|---|
| `SUPABASE_URL` | URL do projeto "Olhar Fino" (Supabase → Project Settings → API) |
| `SUPABASE_SECRET_KEY` | Chave secreta (`sb_secret_...`) ou a antiga `service_role`. **Só no servidor**: nunca com prefixo `NEXT_PUBLIC_` |

Com elas, o checkout grava o pedido **antes** de cobrar (se não gravar, não cobra) e o pagamento confirmado atualiza o pedido. A receita digitada nunca é enviada ao banco.

## Estrutura

- `src/app` — páginas: home, `/catalogo`, `/produto/[slug]`, `/carrinho`, `/checkout`, `/pedido/[ref]`, `/lentes`, `/duvidas`, `/privacidade`
- `src/app/api` — rotas de servidor: `checkout` (grava o pedido e cria a cobrança), `pagamento` (consulta a situação), `webhooks/mercadopago`
- `src/components` — cabeçalho, rodapé, cards, catálogo, detalhes e qualidades do produto, fluxo de lentes, checkout e página do pedido
- `src/components/lens` — ferramentas interativas do guia de lentes (usadas em `/lentes` e no fluxo de lentes)
- `src/components/art/Scenes.tsx` — ilustrações da marca em SVG (fundo da home e do guia)
- `src/lib/catalog.ts` — armações (provisório, até ir para o Supabase) e regras de filtro
- `src/lib/lenses.ts` — opções e preços de lente (provisórios)
- `src/lib/pricing.ts` — cálculo de preço compartilhado entre navegador e servidor
- `src/lib/mercadopago.ts` — integração com o Mercado Pago (só servidor)
- `src/lib/orders-db.ts` — gravação dos pedidos no Supabase (só servidor)
- `src/lib/orders.ts` — resumo do pedido guardado no navegador do cliente
- `public/produtos/` — fotos 1000×1000 padronizadas; `scripts/padronizar_fotos.py` gera novas no mesmo padrão
- `src/app/provador`, `src/components/tryon`, `src/lib/tryon.ts` — provador virtual; `public/provador/armacoes/` tem os recortes e `public/provador/mediapipe/` o modelo do rosto (o motor wasm é copiado do `node_modules` no `dev`/`build`)
- `src/lib/store.ts` — dados públicos da loja (endereço, WhatsApp)
- `docs/DECISOES.md` — decisões técnicas, modelo de segurança do banco e pendências

## Escopo

- Home institucional com identidade vinho, nogueira e marfim.
- Catálogo com filtros, busca, páginas de produtos, variantes, medidas, preços e disponibilidade.
- Carrinho e checkout com Pix e cartão, confirmação de pagamento por webhook e histórico de pedidos.
- Configuração de lentes, envio de receita, revisão pela equipe e acompanhamento da montagem.
- Retirada na loja e entrega, com cálculo de frete.
- Conta do cliente, pedidos e atendimento por WhatsApp.
- Administração de produtos, imagens, pedidos e promoções.
- Provador digital pela câmera com acompanhamento do rosto e armações ajustadas em tempo real (última etapa).

## Identidade

Vinho #4A1F2D, nogueira #76523D, areia #D8C5AE, marfim #F7F3ED e grafite #292524. Interface DM Sans e títulos institucionais Cormorant Garamond, com fontes locais.

## Dados públicos conhecidos

Óticas Olhar Fino. Rua Barão de Jundiaí, 149, loja 01, Lapa, São Paulo. WhatsApp +55 11 97890-0948.

## Decisões e dependências

Ver `docs/DECISOES.md`. Resumo:

- Next.js 16 + React + TypeScript na Vercel; Supabase compartilhado com o sistema interno, com catálogo público por visão restrita e pedidos no schema `store`.
- Pagamento: **Mercado Pago** (Pix pela API de Orders, cartão pelo Checkout Pro). Começar com credenciais de teste (pode ser conta PF); usar conta PJ para cobrar de verdade.
- A receita digitada não vai para o servidor, para o banco nem para o Mercado Pago: só sai do aparelho na mensagem do WhatsApp para a loja.
- Provador: MediaPipe Face Landmarker rodando no navegador (nenhuma imagem sai do aparelho) e a frente de cada armação recortada da foto real (`scripts/recortar_provador.py`). Detalhes em `docs/DECISOES.md`.
- O provador depende de HTTPS e autorização de câmera; quando a câmera é negada, dá para usar uma foto.
- Pedidos de óculos graduados precisam de receita e revisão da equipe antes da fabricação.
- Definir produtos, preços, estoque, frete, políticas comerciais (garantia, troca) e domínio.
- Integração com o sistema interno: primeira etapa feita (ver `docs/PEDIDOS_ONLINE.md`); o contrato completo está em `docs/INTEGRACAO_PEDIDOS.md`.

## Entregas

1. ~~Fundação do projeto, identidade, navegação responsiva e catálogo de demonstração identificado.~~ Feito em 05/12/2026.
2. Produtos reais, fotos, carrinho persistente e gestão de pedidos. *Armações reais, carrinho e pedidos no banco feitos; falta catálogo no banco.*
3. Checkout em sandbox, webhook idempotente, validação de preços no servidor e reserva de estoque. *Checkout, webhook, preço no servidor e gravação dos pedidos feitos em 06/12/2026; falta reservar estoque e converter em venda.*
4. Fluxo de receita e lentes, montagem, retirada e envio. *Fluxo de lentes e guia feitos; falta envio de arquivo da receita e frete.*
5. Testes ponta a ponta, acessibilidade, desempenho e publicação.
6. Provador por câmera, validado em Android e iPhone. *Primeira versão no ar em 06/12/2026 (6 armações); falta validar nos celulares e recortar as demais.*

## Colaboração

Ler AGENTS.md e CLAUDE.md antes de editar. Registrar decisões e estado real das funcionalidades neste repositório. Cada contribuição deve indicar a alteração e sua validação.
