# Olhar Fino — contexto da loja e dos sistemas

Atualizado em 05/12/2026 para colaboração entre Marcos, Codex e Claude.

Este documento reúne decisões do proprietário e a leitura do código disponível do aplicativo interno e da loja virtual. Funcionalidade encontrada no código não equivale a validação nesta data do banco ou da produção. A integração dos pedidos online ainda precisa ser implementada. Consulte [o contrato de integração](INTEGRACAO_PEDIDOS.md) antes de trabalhar em checkout, clientes, estoque ou financeiro.

## 1. A loja

| Informação | Contexto conhecido |
| --- | --- |
| Marca | Óticas Olhar Fino |
| Responsáveis | Marcos e Gustavo, ambos gestores com acesso completo ao sistema interno |
| Endereço | Rua Barão de Jundiaí, 149, loja 01, Lapa, São Paulo |
| WhatsApp comercial | +55 11 97890-0948 |
| Assinatura | A elegância de enxergar bem. |
| Atividade | Venda de óculos completos, armações e lentes, atendimento óptico, montagem, entrega e acompanhamento de clientes |
| Histórico do ponto | A loja assumiu o local da antiga Óticas Barão, também identificada nas fichas como Óptica Nova Barão |

Marcos informou que o WhatsApp comercial foi mantido e que há autorização de contato dos clientes antigos. Isso é contexto informado pelo proprietário. O produto deve registrar a preferência de contato individualmente e permitir sua revogação.

Existe uma campanha discutida para antigos clientes do ponto, com **30% de desconto em óculos completos**, atendimento assinado por Gustavo. Essa condição não foi definida como desconto geral do site. Não publicar automaticamente para todos os clientes nem inventar prazo, preço de referência ou condições adicionais.

Ainda faltam dados comerciais confirmados para a loja virtual, como CNPJ, razão social, horários, CEP validado, domínio próprio, catálogo real, políticas de frete, troca, privacidade e pagamento. Não preencher com informações inventadas.

## 2. Identidade visual

Sofisticação, elegância, modernidade e acolhimento. Estética minimalista de luxo contemporâneo com referências naturais. Evitar excesso de elementos decorativos, texturas e gradientes.

| Uso | Cor |
| --- | --- |
| Principal | Vinho profundo `#4A1F2D` |
| Hover principal | `#351520` |
| Apoio | Nogueira `#76523D` |
| Acento | Areia `#D8C5AE` |
| Fundo | Marfim `#F7F3ED` |
| Texto | Grafite quente `#292524` |
| Texto secundário | `#70655D` |
| Superfícies | Branco `#FFFFFF`, suave `#FCFAF7` |
| Seleção | `#F4E9EC` |
| Bordas | Bege `#E8DED2` |
| Foco | `#985C70` |
| Sucesso / atenção | `#276749` / `#9A6700` |
| Erro / informação | `#B42332` / `#285E83` |

DM Sans é a fonte da interface, com pesos 400, 500, 600 e 700. Cormorant Garamond, principalmente 500, fica nos títulos institucionais e editoriais. Hospedar fontes localmente. Centralizar tokens visuais, usar bordas arredondadas entre 10 e 16 px, sombras discretas e espaçamento generoso.

O proprietário forneceu uma prancha de identidade com símbolo de olho estilizado e versões da marca. Usar arquivos oficiais quando fornecidos. A loja virtual atual usa assinatura tipográfica e ilustrações de óculos em CSS. Não tratar essas ilustrações como fotos de produtos reais.

Todos os fluxos devem funcionar em computador, tablet e celular. O interno também possui tema noturno. Priorizar legibilidade de valores financeiros e campos de exame. Impressos devem funcionar em preto e branco e ocupar uma única folha A4 quando forem fichas ou exames simples.

## 3. Dois produtos com responsabilidades diferentes

| Produto | Repositório / endereço | Responsabilidade |
| --- | --- | --- |
| Sistema interno | [Markaoo/olhar-fino-loja-fisica](https://github.com/Markaoo/olhar-fino-loja-fisica) · [produção](https://olhar-fino-loja-fisica.vercel.app/) | Operação da loja, clientes, exames, orçamentos, vendas, montagem, estoque e financeiro |
| Loja virtual | [Markaoo/Olhar-Fino-Loja-Virtual](https://github.com/Markaoo/Olhar-Fino-Loja-Virtual) | Experiência pública, catálogo, provador, sacola, checkout e acompanhamento do comprador |

O pedido feito no site público **deve aparecer e ser operado no sistema interno**, associado ao cliente, à venda, aos itens, ao pagamento e à preparação dos óculos. Não criar um segundo financeiro ou uma segunda gestão de estoque sem reconciliação.

O interno usa React/TypeScript, Supabase e hospedagem Vercel. O projeto Supabase conhecido é `jorwkvoimwfkwylstjbc`. Esse identificador não concede acesso. Chaves privilegiadas, senhas e dados reais de clientes não devem ser incluídos neste repositório.

## 4. Funcionamento esperado do interno e evidência no código

### Clientes e atendimento

O perfil concentra dados cadastrais, telefone, CPF quando existente, nascimento, responsável, preferência de contato, nota importante, linha do tempo, exames e compras. A busca rápida de clientes deve ficar ampla e centralizada no cabeçalho.

Cada cliente possui UUID técnico e `customer_number` numérico gerado pelo banco. O número é único e protegido contra alteração. Nome repetido não identifica uma pessoa com segurança.

O atendimento deve pedir somente texto do registro e canal, como presencial, telefone, WhatsApp ou e-mail. Usuário, data e hora vêm automaticamente do sistema. Os nomes da equipe são Marcos e Gustavo. O código possui `staff_profiles` para nomes de exibição e `customer_interactions` com registro autenticado. Não usar e-mail como nome visível quando houver nome cadastrado.

O proprietário pediu uma única nota importante por vez, destacada junto ao cliente, com ações compactas por ícones para nota e impressão. Manter esse objetivo ao evoluir a interface.

### Exames

Exames anteriores ficam no perfil, com histórico, comparação, impressão e documentos originais privados. O cadastro em tabela separa longe/perto e OD/OE, com esférico, cilíndrico, eixo, DNP, altura e adição. Também registra data, origem, profissional, convenção de cilindro e observações.

Os campos básicos `od_sphere`, `od_cylinder`, `od_axis` e equivalentes OE representam longe. A migration de medidas adiciona `od_near_*`, `oe_near_*`, DNP e altura. Não confundir grau de perto com adição nem preencher vazio com zero. O código exige eixo quando há cilindro diferente de zero e valida convenção positiva/negativa.

Há fichas antigas importadas por fotografia. Regras combinadas com Marcos

- Telefone e nome têm prioridade. Usar DDD 11 quando ausente. CPF ausente fica em branco.
- Usar a data escrita do exame. Quando ela estiver vazia, usar a data da ficha, conforme decisão final do proprietário, registrando essa origem nas observações.
- Não inventar números ou graus ilegíveis. Sinalizar pendência para conferência.
- Sobrenomes diferentes ou só primeiro nome com demais dados diferentes podem representar pessoas diferentes.
- Telefone compartilhado não autoriza fundir cadastros. Endereço, nome, telefone, grau e contexto devem ser avaliados juntos.
- Algumas fichas em nome de um comprador contêm exame de outra pessoa. Não atribuir a prescrição ao comprador quando o titular for incerto.

Não versionar fotografias, listagens de telefones ou prescrições reais neste repositório. Os arquivos de fichas impressas devem caber em uma página e ter linhas adequadas para preenchimento manual.

### Orçamentos, vendas e montagem

O orçamento possui cliente, número visível, validade, itens de armação/lente/mão de obra, desconto, contexto e condições impressas. Pode ter várias opções de lente com nome comercial, especificações e preço. O código aceita até seis opções. Antes de confirmar a venda, uma opção deve estar escolhida e salva.

Há revisões de orçamento e controle de versão. O PDF deve ter identidade da loja, CPF formatado como `123.456.789-00`, ocupar bem a folha e mostrar apenas informações úteis ao cliente.

A garantia é opcional, em meses. No código, o intervalo aceito é de 1 a 60. Se estiver vazia, o documento não apresenta garantia contratual adicional. Quando informada, começa na entrega e gera `sales.warranty_until`. Essa regra comercial não deve ser interpretada como eliminação de direitos legais.

A RPC `convert_quote` confirma a venda e cria, na mesma transação, venda, baixa de estoque dos produtos controlados, movimentações, conta a receber e acompanhamento de montagem. A venda por orçamento é protegida contra duplicação. A migration de garantia altera a etapa inicial para `production`, apresentada como **Óculos em preparação**.

O acompanhamento permite vincular exame, laboratório, previsão, localização e orientações. A entrega usa `deliver_glasses`, exige conferência e nome de quem recebeu, registra a data e calcula a garantia. O perfil exibe compras e entrega. Cancelamento e estorno precisam seguir as rotinas existentes, preservando histórico.

### Financeiro

O proprietário quer uma visão simples, principalmente uma tabela de entradas e gastos, com resumo mensal, contas a pagar, vencimentos, despesas fixas e ocasionais, pagamento por ação simples, edição de vencimento e remoção de lançamentos feitos por engano quando permitido pelas regras financeiras.

O mês pode começar com resultado previsto negativo por causa das despesas cadastradas. É necessário distinguir valor previsto, contas pendentes e resultado realizado. Pagar uma despesa muda pendência e fluxo realizado, sem cobrar novamente o gasto no previsto.

As tabelas centrais são `accounts`, `payments`, `payment_refunds` e `recurring_expenses`. `accounts.kind` distingue `receivable` e `payable`. Os valores são armazenados como inteiros positivos em centavos, e o sentido vem do tipo da conta. Não gravar despesa negativa no banco para produzir o sinal negativo da interface.

O código calcula valor pago descontando estornos. Existe geração de despesas recorrentes por `ensure_month_expenses`. Há resumo/planejamento e impressão. Resultado positivo deve ser explicado como resultado do controle gerencial, sem afirmar lucro contábil completo se custos, taxas, tributos e demais despesas não estiverem contemplados.

Um pagamento online aprovado deve liquidar a conta vinculada à venda exatamente uma vez. Taxa do gateway e valor líquido devem ser conciliáveis. Visualizar pedido pago na loja virtual não é suficiente para alterar o financeiro sem verificação no servidor.

### Navegação, dashboard e prospecção

O código principal possui Dashboard, Clientes, Prospecção, Orçamentos, Serviços, Produtos e estoque, Financeiro, Parceiros, Auditoria e Configuração. Serviços agrupa óculos em preparação, consertos e tarefas. Produtos e estoque compartilham a área. Agenda, receitas e caixa não são os acessos principais desejados, embora existam estruturas antigas relacionadas no banco/código.

O dashboard deve mostrar saudação com o nome, data atual, metas, produção do mês e necessidade diária para atingir a meta. A preferência mais recente inclui versículo motivador por dia da semana, simples, com referência centralizada abaixo e sem bloco extra ou link. Os atalhos do dashboard foram pedidos para remoção.

Notificações devem ajudar em aniversários, contas vencendo e oportunidade de retorno por exame antigo. Tempo desde exame é sinal de acompanhamento, não diagnóstico automático nem garantia de que o grau perdeu validade.

A prospecção usa contexto de clientes, orçamentos, exames e compras para sugerir prioridade e motivo da oferta. A justificativa precisa ser compreensível pela equipe. Contatos promocionais respeitam preferência individual. Campanhas de WhatsApp não devem ser ativadas como efeito colateral da integração de pedidos.

## 5. Estado real da loja virtual em 05/12/2026

A branch `feat/loja-virtual` contém uma primeira interface em Vite e JavaScript, com tokens da marca e fontes locais. Apesar da proposta inicial de React/TypeScript nos documentos, essa migração não foi executada.

| Entrega | Estado observado |
| --- | --- |
| Home, busca, filtros, detalhes de produto | Implementados com catálogo demonstrativo |
| Sacola, quantidades e subtotal | Implementados em `localStorage`, chave `olhar-fino-cart` |
| Produtos Aurora, Essencial, Siena e Atelier | Demonstração, sem catálogo comercial confirmado |
| Checkout | Prévia de interface, sem cobrança ou criação persistente de pedido |
| Atendimento WhatsApp | Encaminhamento para conversa, sem integração de pedidos |
| Provador | Câmera com sobreposição ilustrativa e ajuste manual |
| Rastreamento facial e modelo 3D real | Pendentes |
| Backend, pedido, webhook e conexão ao interno | Pendentes |
| Validação feita | Build e fluxo de detalhes → sacola → checkout no navegador |
| Validação pendente | Câmera física, Android/iPhone e compra integrada em sandbox |

O provador solicita câmera por ação do usuário, espelha vídeo e encerra as trilhas ao fechar. A ilustração atual não representa medidas reais de ajuste nem substitui medições ópticas.

## 6. Fontes técnicas para Claude

No repositório interno, consultar principalmente

- `src/App.tsx` e `src/lib/repository.ts` para sessão, permissões, carregamento por loja e módulos.
- `src/Customers.tsx`, `src/Prescriptions.tsx` e `src/Documents.tsx` para perfil, exames e arquivos.
- `src/Quotes.tsx` e `src/GlassesServices.tsx` para orçamento, conversão e entrega.
- `src/Finance.tsx`, `src/lib/ledger.ts`, `src/lib/planning.ts` e `src/lib/finance-view.ts` para contas e cálculos.
- `supabase/schema.sql`, `supabase/hardening.sql`, `supabase/storage.sql` e **todas as migrations em ordem**.
- Migrations de perfis de equipe, entrega/garantia, medidas longe/perto, despesas editáveis, opções de lentes e números de cliente.

O `schema.sql` inicial sozinho não representa o estado final. Migrations adicionam campos, funções, permissões e alterações importantes. Antes de migrar produção, comparar o banco real com o histórico aplicado. Esta documentação não executou migrations nem validou o conteúdo atual da produção.

Na loja virtual, consultar `src/main.js`, `src/style.css`, `src/tokens.css`, `README.md`, `AGENTS.md`, `CLAUDE.md` e [INTEGRACAO_PEDIDOS.md](INTEGRACAO_PEDIDOS.md).
