# Óticas Olhar Fino — loja online

Projeto público para clientes da Óticas Olhar Fino.

## Contexto para desenvolvimento

- [Loja, identidade, decisões e funcionamento do sistema interno](docs/CONTEXTO_OLHAR_FINO.md).
- [Contrato proposto para pedidos da loja virtual chegarem ao interno](docs/INTEGRACAO_PEDIDOS.md).

O sistema interno continua responsável pela operação comercial. A integração deve vincular pedido, cliente, venda, pagamento, estoque e preparação/entrega, sem lançamentos duplicados. Essa integração ainda não está implementada.

## Estado atual

Primeira interface implementada na branch `feat/loja-virtual`. Catálogo demonstrativo com busca e filtros, detalhes, sacola persistente com quantidades e subtotal, prévia de checkout e câmera com sobreposição ilustrativa de armação e ajuste manual. Fontes locais e tokens de marca centralizados.

Executar `npm ci` e `npm run dev`. Gerar a versão de produção com `npm run build` e inspecionar com `npm run preview`.

Validação realizada em 05/12/2026: build de produção e fluxo de detalhes → adicionar à sacola → checkout no navegador. O acesso à câmera em dispositivo físico e o visual em diferentes dispositivos ainda precisam de validação.

### Pendências de implementação

- Trocar modelos e preços de demonstração por produtos reais, fotos, variantes e estoque.
- Implementar backend, gestão de produtos, conta e pedidos persistentes.
- Implementar rastreamento facial e recursos de cada armação no provador. A versão atual usa ajuste manual e ilustrações CSS.
- Selecionar e configurar gateway, criar checkout no servidor e validar webhook em sandbox. A interface atual encaminha consulta pelo WhatsApp e não processa pagamentos.
- Implementar receita, lentes, revisão, entrega e acompanhamento.
- Revisar conteúdo comercial, privacidade e condições com a loja.
- Publicar ambiente de homologação e executar testes em Android e iPhone.

## Escopo

- Home institucional com identidade vinho, nogueira e marfim.
- Catálogo com filtros, busca, páginas de produtos, variantes, medidas, preços e disponibilidade.
- Provador digital pela câmera com acompanhamento do rosto e armações ajustadas em tempo real.
- Carrinho e checkout com Pix e cartão, confirmação de pagamento por webhook e histórico de pedidos.
- Configuração de lentes, envio de receita, revisão pela equipe e acompanhamento da montagem.
- Retirada na loja e entrega, com cálculo de frete.
- Conta do cliente, pedidos e atendimento por WhatsApp.
- Administração de produtos, imagens, pedidos e promoções.

## Identidade

Vinho #4A1F2D, nogueira #76523D, areia #D8C5AE, marfim #F7F3ED e grafite #292524. Interface DM Sans e títulos institucionais Cormorant Garamond, com fontes locais.

## Dados públicos conhecidos

Óticas Olhar Fino. Rua Barão de Jundiaí, 149, loja 01, Lapa, São Paulo. WhatsApp +55 11 97890-0948.

## Decisões e dependências

- A interface atual usa Vite e JavaScript. React e TypeScript foram propostos inicialmente, mas não foram adotados nesta primeira versão. Definir a evolução técnica junto ao backend de pedidos.
- Escolher gateway de pagamento e usar ambiente de testes antes de habilitar cobranças reais.
- Cada armação precisa de imagens, medidas e recursos próprios para o provador. Definir entre modelos 3D e integração especializada após prova técnica.
- O provador depende de HTTPS e autorização de câmera. Processar imagens localmente sempre que possível e oferecer navegação quando a câmera for negada.
- Pedidos de óculos graduados precisam de receita e revisão da equipe antes da fabricação.
- Definir produtos, preços, estoque, frete, políticas comerciais e domínio.
- Integração com o sistema interno exige contratos de API e permissões próprias para os dados públicos e de pedidos.

## Entregas

1. Fundação do projeto, identidade, navegação responsiva e catálogo de demonstração identificado.
2. Produtos reais, carrinho persistente e gestão de pedidos.
3. Prova técnica do provador por câmera e validação em Android e iPhone.
4. Checkout em sandbox, webhook idempotente, validação de preços no servidor e reserva de estoque.
5. Fluxo de receita e lentes, montagem, retirada e envio.
6. Testes ponta a ponta, acessibilidade, desempenho e publicação.

## Colaboração

Ler AGENTS.md e CLAUDE.md antes de editar. Registrar decisões e estado real das funcionalidades neste repositório. Cada contribuição deve indicar a alteração e sua validação.

