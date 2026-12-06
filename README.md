# Óticas Olhar Fino — loja online

Projeto público para clientes da Óticas Olhar Fino.

## Contexto para desenvolvimento

- [Loja, identidade, decisões e funcionamento do sistema interno](docs/CONTEXTO_OLHAR_FINO.md).
- [Contrato proposto para pedidos da loja virtual chegarem ao interno](docs/INTEGRACAO_PEDIDOS.md).
- [Decisões técnicas desta versão](docs/DECISOES.md).

O sistema interno (`Markaoo/olhar-fino-loja-fisica`) continua responsável pela operação comercial. Todo pedido da loja virtual deve chegar a ele com cliente, itens, pagamento e acompanhamento, sem lançamentos duplicados. Essa integração ainda não está implementada.

## Estado atual

Em 06/12/2026 a main passou a ter esta versão em Next.js, por decisão do dono. Ela substitui a primeira interface Vite (PR #1), que segue no histórico do Git. O provador manual por câmera daquela versão não foi trazido: o provador fica para a última etapa.

Funcionalidades implementadas, com dados **de demonstração**:

| Funcionalidade | Estado |
|---|---|
| Home institucional (destaques, como funciona, loja) | Pronta, validada no navegador (desktop e celular) |
| Navegação responsiva com menu mobile | Pronta, validada |
| Catálogo com busca, filtros (tipo, formato, material, estilo, preço) e ordenação, salvos na URL | Pronto, validado com dados de demonstração |
| Página de produto com cores, medidas e disponibilidade | Pronta, validada com dados de demonstração |
| Logo em vetor (cabeçalho e ícone da aba) | Pronto, redesenhado a partir do logo enviado |
| Escolha de lentes em etapas (com grau, sem grau, leitura, só armação; multifocal com campo de visão; tratamentos; receita digitada com validação) | Pronta, validada no navegador. **Preços de lente provisórios** |
| Carrinho salvo no navegador | Pronto, validado |
| Checkout (dados, retirada ou entrega, Pix ou cartão) | Interface pronta e validada. **Não registra pedido nem cobra**: conclui pelo WhatsApp |
| Produtos reais (Supabase) | Pendente: migração proposta em `docs/DECISOES.md`, aguardando aprovação |
| Armações reais com fotos padronizadas (11 modelos, 19 fotos) | Prontas, validadas. **Nomes, preços e estoque provisórios**; algumas medidas a confirmar |
| Pagamento online (gateway em sandbox) e pedidos no banco | Pendente |
| Envio de foto/PDF da receita, frete automático | Pendente |
| Provador virtual | Pendente (última etapa) |

O site está com `noindex` enquanto os dados forem de demonstração.

## Como rodar

Requer Node.js 20.9 ou mais novo.

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # build de produção (também confere os tipos)
```

Estrutura:

- `src/app` — páginas (home, `/catalogo`, `/produto/[slug]`, `/carrinho`, `/checkout`)
- `src/components` — cabeçalho, rodapé, cards, catálogo, detalhes do produto e fluxo de lentes
- `src/lib/catalog.ts` — armações (provisório, até ir para o Supabase) e regras de filtro
- `src/lib/lenses.ts` — opções e preços de lente (provisórios)
- `public/produtos/` — fotos 1000×1000 padronizadas; `scripts/padronizar_fotos.py` gera novas no mesmo padrão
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
- Pagamento: começar em sandbox (pode ser conta PF); usar conta PJ para cobrar de verdade. Gateway a definir.
- Cada armação precisa de imagens, medidas e recursos próprios para o provador. Definir entre modelos 3D e integração especializada após prova técnica.
- O provador depende de HTTPS e autorização de câmera. Processar imagens localmente sempre que possível e oferecer navegação quando a câmera for negada.
- Pedidos de óculos graduados precisam de receita e revisão da equipe antes da fabricação.
- Definir produtos, preços, estoque, frete, políticas comerciais e domínio.
- Integração com o sistema interno exige contratos de API e permissões próprias para os dados públicos e de pedidos (ver `docs/INTEGRACAO_PEDIDOS.md`).

## Entregas

1. ~~Fundação do projeto, identidade, navegação responsiva e catálogo de demonstração identificado.~~ Feito em 05/12/2026.
2. Produtos reais, fotos, carrinho persistente e gestão de pedidos.
3. Checkout em sandbox, webhook idempotente, validação de preços no servidor e reserva de estoque.
4. Fluxo de receita e lentes, montagem, retirada e envio.
5. Testes ponta a ponta, acessibilidade, desempenho e publicação.
6. Provador por câmera, validado em Android e iPhone.

## Colaboração

Ler AGENTS.md e CLAUDE.md antes de editar. Registrar decisões e estado real das funcionalidades neste repositório. Cada contribuição deve indicar a alteração e sua validação.
