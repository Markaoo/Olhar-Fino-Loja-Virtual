# Contexto para Claude

Leia README.md, AGENTS.md, [o contexto completo da loja e do interno](docs/CONTEXTO_OLHAR_FINO.md), [o contrato proposto de integração dos pedidos](docs/INTEGRACAO_PEDIDOS.md) e [as decisões técnicas](docs/DECISOES.md).

Requisito central de Marcos — todo pedido da loja virtual deve chegar ao sistema interno da Olhar Fino, com cliente, itens, pagamento e acompanhamento de preparação/entrega. O interno está em `Markaoo/olhar-fino-loja-fisica`. Reaproveitar o fluxo transacional existente de orçamento, venda, estoque, conta e serviço. Proteger contra duplicação por reenvio de checkout e webhook. Comprador público não recebe permissões da equipe.

Desde 06/12/2026 a main tem a versão em Next.js 16 + TypeScript: catálogo com as armações reais e fotos padronizadas, fluxo de lentes, carrinho no navegador e checkout de demonstração que conclui pelo WhatsApp. A primeira interface Vite (PR #1) foi substituída por decisão do dono e segue no histórico. Preços, estoque, backend, pagamento, pedidos no interno e provador continuam pendentes. Consulte o README para validações e próximos passos.

O usuário deseja colaborar entre Codex e Claude pelo GitHub. Consulte a branch atual e as alterações existentes antes de editar. Registre o que foi implementado e validado, incluindo dependências externas pendentes.
