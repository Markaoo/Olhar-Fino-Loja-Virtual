# Pedidos online: o que está implementado

Estado em 06/12/2026. Substitui, na prática, a parte "proposta" de `INTEGRACAO_PEDIDOS.md` para a primeira etapa.

## Banco (Supabase "Olhar Fino", o mesmo do sistema interno)

Migração aplicada em 06/12/2026 com o ok do dono: `online_store_orders`.
O arquivo SQL fica no repositório do sistema interno:
`Markaoo/olhar-fino-loja-fisica/olhar-fino/supabase/migrations/20261206200000_online_store_orders.sql`.

- Nenhuma tabela existente foi alterada.
- Tudo fica no schema `store`, que **não** é exposto pela API (sem permissão para `anon` e `authenticated`; RLS ligado e sem políticas).
- Tabelas: `store.online_orders`, `store.online_order_items`, `store.online_order_events`, `store.payment_events`, `store.config` (guarda o `shop_id` da loja).
- **A receita óptica não é gravada.** O servidor não a envia e a função ainda descarta o campo `prescription`, se vier.

Funções:

| Função | Quem pode chamar | O que faz |
|---|---|---|
| `store_create_online_order(p jsonb)` | só a chave secreta (servidor do site) | Cria o pedido com itens. Idempotente pelo número `OF......-.....`. Confere que a soma dos itens bate com o subtotal |
| `store_attach_provider(ref, id)` | só a chave secreta | Guarda o id do pedido Pix no Mercado Pago |
| `store_record_payment(ref, tipo, id, situação, valor)` | só a chave secreta | Registra a situação consultada no Mercado Pago. Ignora repetições, **não aprova se o valor pago for diferente do total** (registra o evento `valor_divergente`) e nunca rebaixa um pedido já pago |
| `online_orders_list(p_shop)` | equipe logada (gestão, atendimento, caixa) | Lista os pedidos com itens e histórico |
| `online_order_set_stage(p_shop, p_order, p_stage, p_note)` | gestão e atendimento | Muda a etapa (novo, em revisão, em preparação, pronto, enviado, entregue, cancelado) e registra quem mudou |

Testado no banco com dados fictícios (apagados depois): criação, repetição do mesmo pedido, valor divergente, aprovação, aviso repetido, recusa depois de pago (não rebaixa), pedido inexistente, receita descartada e recusa de quem não é da loja.

O Security Advisor aponta só o esperado: tabelas com RLS sem políticas (acesso apenas por funções) e as duas funções da equipe, que conferem o papel por dentro. O aviso de "proteção contra senhas vazadas" desligada já existia e é do Auth.

## Site (este repositório)

- `src/lib/orders-db.ts`: chamadas às funções acima, só no servidor.
- `/api/checkout`: com o Mercado Pago ligado **e** o banco configurado, grava o pedido **antes** de cobrar. Se não conseguir gravar, não cobra e pede para tentar de novo ou fechar pelo WhatsApp.
- `/api/pagamento` e o webhook: depois de consultar o Mercado Pago, registram a situação com o valor pago.
- Em modo demonstração (sem `MP_ACCESS_TOKEN`) nada é gravado.

Variáveis na Vercel (o dono configura; nunca no código):

| Variável | Valor |
|---|---|
| `SUPABASE_URL` | URL do projeto "Olhar Fino" (Project Settings → API) |
| `SUPABASE_SECRET_KEY` | chave secreta (`sb_secret_...`) ou a antiga `service_role`. **Só no servidor**, nunca com prefixo `NEXT_PUBLIC_` |

Sem essas duas variáveis o site funciona como antes, só sem gravar no banco.

## Sistema interno

Nova página **Pedidos online** no menu (`olhar-fino/src/OnlineOrders.tsx`): lista os pedidos em aberto ou todos, mostra pagamento, entrega, itens, lentes e histórico, link do WhatsApp do cliente e aviso quando o pedido tem lente de grau (a equipe confirma a receita com o cliente). Gestão e atendimento mudam a etapa; o caixa só vê.

## Próxima etapa (ainda não feito)

- Transformar o pedido online em cliente, orçamento e venda do sistema interno (com `customer_id`, `quote_id` e `sale_id`, já previstos na tabela) sem lançar duas vezes no financeiro.
- Reservar e baixar estoque.
- Envio do arquivo da receita (precisa de Storage com acesso restrito).
- Estorno pelo Mercado Pago refletido no pedido.
