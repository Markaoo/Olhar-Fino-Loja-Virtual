# Contexto para Claude

Leia README.md, AGENTS.md, [o contexto completo da loja e do interno](docs/CONTEXTO_OLHAR_FINO.md), [o contrato proposto de integração dos pedidos](docs/INTEGRACAO_PEDIDOS.md) e [as decisões técnicas](docs/DECISOES.md).

Requisito central de Marcos — todo pedido da loja virtual deve chegar ao sistema interno da Olhar Fino, com cliente, itens, pagamento e acompanhamento de preparação/entrega. O interno está em `Markaoo/olhar-fino-loja-fisica`. Reaproveitar o fluxo transacional existente de orçamento, venda, estoque, conta e serviço. Proteger contra duplicação por reenvio de checkout e webhook. Comprador público não recebe permissões da equipe.

Desde 06/12/2026 a main tem a versão em Next.js 16 + TypeScript: catálogo com as armações reais e fotos padronizadas, fluxo de lentes com "saiba mais" interativo, guia de lentes (`/lentes`), carrinho no navegador e checkout com Mercado Pago (Pix pela API de Orders, cartão pelo Checkout Pro), com página do pedido e webhook. Sem `MP_ACCESS_TOKEN` o checkout roda em modo demonstração. A primeira interface Vite (PR #1) foi substituída por decisão do dono e segue no histórico.

Continuam pendentes: preços e estoque reais, gravar pedidos no Supabase (schema `store`, precisa do ok do dono por ser o banco de produção do interno), integração com o interno, envio de arquivo da receita e frete automático. O provador (`/provador`) teve a primeira versão em 06/12/2026: MediaPipe no navegador, 6 armações recortadas das fotos reais, câmera ainda não testada em celular (ver "Provador virtual" em `docs/DECISOES.md`). As fotos de `public/produtos/` e `public/campanha/` já estão no repositório (imagens binárias sobem pela página de upload do GitHub). Em 06/12/2026 entraram: campanha servida pelo otimizador do Next (~35 KB no celular, em vez de 1,4 MB), prévia de link com a marca (`opengraph-image.tsx`) e foto do produto nas páginas de produto, grade `.product-grid` (2 colunas no celular) com cartão compacto, revelação leve ao rolar (`ScrollReveal`) e sugestões no carrinho vazio. Consulte o README para validações e próximos passos.

Desde 07/12/2026 (decisão do dono): só entrega em casa, sem retirada; frete grátis para todo o Brasil; lente fica pronta em uns 5 dias úteis; ajuste só se o cliente levar à loja; envio pelo Melhor Envio com coleta da Loggi. Mercado Pago em teste com webhook configurado; Pix testado de ponta a ponta (ver `docs/DECISOES.md`).

Regras que valem sempre: só fotos reais para produtos (ilustrações da marca só como ambiente); a receita digitada não vai para o servidor nem para o Mercado Pago; credenciais só em variável de ambiente; nada de prometer garantia, troca ou prazo de entrega sem confirmação do dono (frete grátis já confirmado).

O usuário deseja colaborar entre Codex e Claude pelo GitHub. Consulte a branch atual e as alterações existentes antes de editar. Registre o que foi implementado e validado, incluindo dependências externas pendentes.
