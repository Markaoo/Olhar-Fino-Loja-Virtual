# Integração da loja virtual com o sistema interno

Contrato proposto em 05/12/2026. **Ainda não implementado.** As tabelas e endpoints novos abaixo são uma especificação, não recursos disponíveis. Ler também [o contexto da Olhar Fino](CONTEXTO_OLHAR_FINO.md).

## Objetivo e critério principal

Uma compra feita no site público precisa chegar ao interno, sem digitação duplicada, com cliente correto, itens, pagamento, entrega e histórico. A equipe deve identificar imediatamente a origem **Loja virtual** e acompanhar a preparação e entrega na rotina existente.

O pedido deve aparecer no interno assim que for persistido, inclusive aguardando pagamento ou revisão. A venda financeira e o fluxo de montagem são criados somente quando as condições de pagamento, disponibilidade e revisão aplicáveis forem satisfeitas. Pagamento pendente não deve aparecer como dinheiro recebido.

## Arquitetura recomendada

```mermaid
flowchart TD
  A[Loja virtual] --> B[API de pedidos no servidor]
  B --> C[Pedido persistido e reserva de estoque]
  C --> D[Pedido online visível no interno]
  B --> E[Checkout do gateway]
  E --> F[Webhook verificado no servidor]
  F --> G[Pagamento registrado uma vez]
  G --> H[Revisão óptica quando necessária]
  H --> I[Transação de confirmação comercial]
  I --> J[Venda e conta vinculadas]
  I --> K[Estoque e Óculos em preparação]
  K --> L[Conferência e entrega pela equipe]
  L --> M[Histórico do cliente e garantia]
  L --> N[Acompanhamento do comprador]
```

Usar o interno como fonte da operação e do estoque. Recomenda-se integrar ao mesmo banco Supabase mediante camada de servidor e migrations revisadas, preservando o isolamento por `shop_id`. O catálogo público deve ser uma projeção de campos autorizados, sem acesso às tabelas privadas da loja.

O navegador público não recebe permissões de gestor nem chave `service_role`. A chave pública do Supabase só pode acessar recursos explicitamente permitidos por RLS. Se o backend usar credencial privilegiada, limitar a superfície de operação e validar autenticação, loja, entradas e autorização em cada endpoint.

As RPCs atuais usam usuário autenticado e associação à loja. Um backend privilegiado não deve assumir que pode chamá-las corretamente sem esse contexto. Não criar uma associação de gestor para todos os compradores nem remover verificações de `private.has_role`. Criar funções específicas de integração, com execução restrita ao servidor, reaproveitando lógica transacional auditada.

## Dados existentes que devem ser reaproveitados

| Entidade interna | Uso na integração |
| --- | --- |
| `customers` | Cadastro do comprador/titular identificado, com UUID e código imutável |
| `products` | Produto e estoque operacional, SKU e preço interno em centavos |
| `quotes`, `quote_items`, `quote_revisions` | Base comercial compatível com a venda atual e suas revisões |
| `sales` | Venda confirmada, associada ao orçamento |
| `work_orders` | Preparação, laboratório, exame, conferência e entrega |
| `accounts` | Conta a receber da venda ou conta a pagar de despesas/taxas |
| `payments`, `payment_refunds` | Recebimentos e estornos conciliáveis |
| `stock_movements` | Baixa e devolução rastreáveis |
| `prescriptions` e documentos privados | Receita e medições após revisão da equipe |
| `customer_interactions`, `audit_events` | Histórico e rastreabilidade sem fingir autoria de funcionário |
| `staff_profiles`, `memberships` | Identidade e permissões exclusivas da equipe |

Atualmente `sales.quote_id` é obrigatório e único, e `work_orders.sale_id` e `accounts.sale_id` também são únicos. Um pedido online deve produzir orçamento compatível antes da conversão, ou uma migration cuidadosamente projetada deve mudar esse contrato. Não inserir venda isolada ignorando essas relações.

`convert_quote` já bloqueia linhas, valida validade, impede venda duplicada por orçamento e movimenta o estoque dos produtos controlados. Também cria conta e serviço. Reutilizar sua lógica mediante função restrita adequada à integração. **Não chamar conversão e depois repetir manualmente baixa, conta ou serviço.**

## Modelo adicional proposto

Definir nomes finais após comparar schema real e migrations. As seguintes entidades são necessárias conceitualmente.

| Entidade proposta | Campos essenciais |
| --- | --- |
| `online_orders` | UUID, número público único, `shop_id`, identidade do comprador, `customer_id` reconciliado, `quote_id`, `sale_id`, estado comercial, estado de pagamento, modo de entrega, totais em centavos, moeda BRL, datas, chave idempotente, versão |
| `online_order_items` | Pedido, produto/variante interna, SKU, descrição e preço congelados, quantidade, lente escolhida, especificações e garantia contratada |
| `online_order_events` | Pedido, evento, ator real, origem, data do servidor, identificador externo e resultado |
| `payment_events` | Provedor, ID único do evento, ID do pagamento, pedido, tipo, estado de processamento, tentativas e erro sanitizado |
| `stock_reservations` | Produto/variante, pedido, quantidade, validade e estado da reserva |
| Vínculo de identidade do comprador | Conta autenticada pública e cliente interno reconciliado, sem conceder associação de funcionário |
| Publicação de catálogo | Produto/variante, ativo no site, descrição pública, fotos, medidas e recursos do provador |

Manter snapshots de preço, descrição, lentes, endereço e condições no pedido para que mudanças futuras no cadastro não alterem uma compra já feita. Separar comprador, paciente/titular do exame e destinatário quando forem pessoas diferentes.

Criar unicidade para provedor + evento, provedor + pagamento, chave de checkout por comprador/contexto e vínculo pedido → venda. Os eventos de processamento devem ter estado persistido para recuperação após falha. Um evento recebido não pode ser marcado como concluído antes do efeito transacional necessário.

## Contrato de API proposto

Os caminhos são sugestões. Nenhum está implementado na interface atual.

| Operação | Contrato e proteção |
| --- | --- |
| `GET /api/catalog` | Somente produtos publicados e campos públicos. Disponibilidade comercial, sem custos ou dados privados |
| `POST /api/checkout` | Recebe IDs, quantidade, escolha de lentes, cliente/entrega e chave idempotente. Servidor calcula preço, desconto elegível, frete e total, reserva estoque e persiste pedido antes de criar checkout |
| `GET /api/orders/:id` | Comprador autenticado só vê seu próprio pedido. Alternativa de acompanhamento deve usar token opaco e limitado, nunca só número sequencial |
| `POST /api/payments/webhook` | Valida autenticidade do provedor, consulta pagamento quando necessário, verifica moeda, valor e pedido, processa evento idempotente |
| `POST /api/orders/:id/prescription` | Upload privado com limite e validação de arquivo, acesso do titular autorizado e da equipe, revisão obrigatória |
| Ações internas de revisão e entrega | Restritas à equipe e à loja, com versão esperada e auditoria |

O cliente não escolhe livremente `shop_id`, preço, situação de pagamento, `customer_id` interno, percentual de desconto ou responsável pelo atendimento. Configurar a loja no servidor e validar o vínculo de identidade.

Respostas de checkout retornam número do pedido, totais verificados e URL ou dados de pagamento do provedor. Mensagens de erro devem explicar estoque insuficiente, mudança de preço, receita pendente ou indisponibilidade temporária. Repetir a mesma solicitação deve retornar o mesmo pedido quando o conteúdo for igual. Reutilização de chave com conteúdo diferente deve ser rejeitada.

## Ciclo do pedido e integração comercial

1. O comprador seleciona produto, variante e lente. O servidor revalida publicação, preço e estoque e calcula todos os valores em centavos inteiros.
2. O servidor persiste pedido e reserva de estoque com vencimento. O interno passa a exibir o pedido como **Aguardando pagamento**, com pendências de receita/revisão separadas.
3. O servidor cria a sessão no gateway usando referência estável do pedido. Timeout exige consultar a sessão existente antes de criar outra cobrança.
4. O webhook autenticado confirma pagamento, valor e moeda. Redirecionamento de sucesso do navegador não confirma recebimento.
5. O pagamento fica persistido mesmo se a integração comercial falhar temporariamente. A fila de conciliação interna mostra **Pago — integração pendente**, com nova tentativa idempotente e alerta para a equipe.
6. Para óculos graduados, a equipe confere receita, titular, medidas e lente antes de liberar fabricação. A confirmação comercial converte para os registros internos em uma transação e vincula o recebimento já verificado à conta criada.
7. A confirmação transforma a reserva em baixa, sem descontar estoque duas vezes. A reserva reduz a disponibilidade desde o checkout. A lógica de conversão precisa conhecer reservas para não rejeitar ou vender o mesmo estoque em canais diferentes.
8. O pedido aparece em **Serviços → Óculos em preparação** e no perfil do cliente. Usar origem e número online visíveis. A equipe informa laboratório, prazo e orientações.
9. A entrega segue a conferência e identificação do recebedor. A garantia opcional começa na entrega, como no interno, e o histórico do cliente apresenta a venda finalizada.
10. O comprador acompanha somente estados e informações destinados a ele. Observações internas, custo, prospecção e comentários da equipe permanecem privados.

Para itens sem necessidade de montagem, definir fluxo de separação/entrega adequado antes de publicar. Não enviar toda compra de acessórios para fabricação de óculos. A primeira versão pode limitar explicitamente o catálogo aos tipos cujo fluxo tenha sido validado.

## Cliente, receita e comunicação

Não localizar nem mesclar pessoas automaticamente apenas por nome ou telefone. Há telefones familiares compartilhados e fichas históricas de titulares diferentes. A identidade autenticada e verificada pode apontar para um cadastro reconciliado pela equipe. Correspondências incertas entram em revisão, sem expor que outro cadastro existe.

O exame é informação privada. Upload não publica a receita nem autoriza campanhas. Não converter grau vazio em zero, não deduzir receita por imagem de provador e não assumir que o comprador é o paciente.

Registrar eventos de pedido com origem **Loja virtual** e ator de integração verdadeiro. Não preencher Marcos/Gustavo como autores de ação automática. A RPC atual de atendimento exige usuário real e possui verificações de autoria. Criar caminho de evento de sistema separado, mantendo essas garantias.

Separar comunicação transacional da autorização promocional. Um pedido ou envio de receita não implica inscrição em campanha de 30%. Proteger endpoints contra abuso e limitar pedidos de checkout e uploads.

## Financeiro, cancelamento e estoque

O total bruto recebido liquida a conta a receber uma única vez. Taxas precisam de lançamento separado ou estrutura conciliável, conforme modelo financeiro escolhido. Registrar também líquido e data prevista de repasse quando o gateway fornecer, sem contar o repasse como segunda venda.

Cartão parcelado requer separar pagamento aprovado do calendário de repasses. Pagamento parcial, reembolso parcial, chargeback e cancelamento precisam de estados próprios e regras explícitas. Não marcar entrega como pagamento nem pagamento como entrega.

Cancelar pedido não pago libera a reserva. Cancelar pedido pago exige estorno verificado e reversões financeiras rastreáveis. Retorno ao estoque depende da condição física e da etapa de montagem, especialmente em lente personalizada. Não apagar venda, pagamento ou evento para esconder cancelamento.

## Mudanças necessárias no interno

- Área de pedidos online ou filtro de origem, mostrando novos pedidos, pendências de revisão e falhas de conciliação.
- Número online e vínculo para venda/orçamento/cliente em cada registro relacionado.
- Aprovação óptica antes de montagem e resolução de identidade duplicada.
- Eventos no perfil com origem online, pagamento, preparação, entrega e eventual estorno.
- Catálogo publicado e variantes vinculados ao estoque operacional, com disponibilidade considerando reservas.
- Conciliação de pagamentos e taxas, repetição segura de integração e alertas de pedido pago sem serviço.
- Estado de acompanhamento público derivado da operação, com campos explicitamente permitidos.

O carregamento atual do interno lê tabelas por loja através de `readShop`. Adicionar uma tabela ao backend não faz a interface exibi-la automaticamente. Atualizar o carregamento, as telas e as permissões apropriadas. Compradores públicos não podem usar esse carregamento geral.

## Ordem de implementação e critérios de aceite

1. **Conferir a base.** Comparar banco aplicado com migrations do interno, confirmar catálogo real e gateway, definir variantes, entrega, medidas e momento de cobrança/revisão. Não recriar tabelas existentes nem resetar dados operacionais.
2. **Persistir pedidos.** Criar migrations e API restritas, identidade pública separada da equipe e área de pedidos no interno. Testar pedido pendente visível nos dois lados com dados fictícios.
3. **Conectar estoque e preços.** Publicação autorizada, cálculo no servidor, snapshots e reserva transacional. Duas compras concorrentes da última unidade não podem ambas ser confirmadas.
4. **Integrar pagamento em sandbox.** Checkout e webhook autenticado. Evento repetido, fora de ordem ou com valor incorreto não duplica nem liquida indevidamente. Falha após pagamento deve ser recuperável.
5. **Integrar operação.** Confirmar um pedido cria exatamente uma venda, conta e acompanhamento aplicável. Estoque baixa uma vez. Receita e lente ficam corretamente vinculadas após revisão.
6. **Entregar e estornar.** Entrega aparece no histórico e calcula garantia quando contratada. Cancelamentos e estornos preservam consistência e rastreabilidade.
7. **Validar segurança e dispositivos.** Um comprador não lê pedido ou receita de outro. Usuário de outra loja não acessa dados. Nenhuma chave privilegiada no bundle. Testar Android/iPhone, câmera negada, carrinho, checkout e retorno do gateway.
8. **Publicar.** Configurar variáveis no servidor por ambiente, URLs de retorno e webhook em HTTPS, logs sanitizados e alertas de falha. Habilitar cobranças reais somente depois da compra integrada de teste e revisão das condições comerciais.

## O que esta documentação não afirma

Não há API, tabelas online, checkout real, gateway escolhido, estoque público sincronizado ou integração com o interno entregues por este documento. Não foi realizada cobrança, migração de banco ou alteração de dados reais. Ele define o contexto e o contrato para que Claude e Codex implementem o mesmo fluxo, sem criar sistemas comerciais desconectados.
