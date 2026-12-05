# Contexto para Claude

Leia README.md, AGENTS.md, [o contexto completo da loja e do interno](docs/CONTEXTO_OLHAR_FINO.md) e [o contrato proposto de integração dos pedidos](docs/INTEGRACAO_PEDIDOS.md).

Requisito central de Marcos — todo pedido da loja virtual deve chegar ao sistema interno da Olhar Fino, com cliente, itens, pagamento e acompanhamento de preparação/entrega. O interno está em `Markaoo/olhar-fino-loja-fisica`. Reaproveitar o fluxo transacional existente de orçamento, venda, estoque, conta e serviço. Proteger contra duplicação por reenvio de checkout e webhook. Comprador público não recebe permissões da equipe.

A branch `feat/loja-virtual` contém a primeira interface Vite com JavaScript, catálogo demonstrativo, sacola persistente e provador manual por câmera. Checkout real, rastreamento facial, catálogo real, backend e pedidos permanecem pendentes. A integração documentada ainda precisa ser implementada. Consulte o README para validações e próximos passos.

O usuário deseja colaborar entre Codex e Claude pelo GitHub. Consulte a branch atual e as alterações existentes antes de editar. Registre o que foi implementado e validado, incluindo dependências externas pendentes.

