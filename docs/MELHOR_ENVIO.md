# Cotação do Melhor Envio

A loja oferece frete grátis. No checkout, a consulta mostra o prazo de trânsito do serviço de menor custo. O prazo começa após a postagem. O tempo de montagem continua informado à parte. Em Pedidos online, Detalhes → Cotar frete compara menor custo e menor prazo para o CEP do pedido. Empates usam o menor prazo entre os mais baratos e o menor preço entre os mais rápidos.

## Configuração da loja virtual

Para a primeira simulação de um par, o sandbox usa **0,30 kg e 21 × 17 × 8 cm externos** quando as respectivas variáveis estão ausentes. A estimativa inclui óculos, estojo rígido, flanela, caixa, proteção e lacre. Como referência, há uma [caixa de 72 g](https://www.123caixas.com/caixa-mlt-201-19x16x7-cm) e um [estojo de 77 g](https://www.pepperone.com.br/brindes-personalizados/8994-estojo-rigido-para-oculos-em-pu-com-interior-aveludado-personalizado). Ao escolher a embalagem, substituir a estimativa pelas medidas e pelo peso de uma unidade fechada. Em produção as quatro variáveis continuam explícitas.

Configurar as variáveis no servidor do site público e aplicar em um novo deploy. Para testar, usar o token do sandbox em Preview. Para vender, usar o token da conta real em Production. O token precisa de permissão de cotação (`shipping-calculate`). Escolher serviços que a loja consegue postar e que aceitam a mercadoria.

| Variável | Valor |
|---|---|
| MELHOR_ENVIO_AMBIENTE | sandbox ou production |
| MELHOR_ENVIO_TOKEN | Token secreto do ambiente escolhido |
| MELHOR_ENVIO_EMAIL | E-mail técnico de contato usado no User-Agent |
| MELHOR_ENVIO_CEP_ORIGEM | CEP real de postagem, com oito dígitos |
| MELHOR_ENVIO_COMPRIMENTO_CM, MELHOR_ENVIO_LARGURA_CM, MELHOR_ENVIO_ALTURA_CM | Medidas externas do pacote fechado, em centímetros |
| MELHOR_ENVIO_PESO_KG | Peso total do produto embalado em quilogramas, com ponto decimal |
| MELHOR_ENVIO_SERVICOS | Opcional. IDs das modalidades habilitadas para expedição, separados por vírgulas. O padrão consulta as modalidades retornadas pela conta. |

A primeira versão usa um volume por par e o valor do item com lentes para a cotação. Antes de ativar, medir o kit e confirmar se essa é a forma de postagem da loja. Um pacote consolidado com vários pares exige outra regra de embalagem. Os valores informados à API de cotação são estimativas e não alteram o pagamento. A cotação é sob demanda, sem compra de etiqueta, persistência ou lançamento financeiro.

## Integração dos ambientes

O painel interno consulta a rota pública de simulação `POST /api/frete` apenas com o CEP e os valores unitários em centavos. Em produção, os domínios atuais já são os padrões. Para testar dois previews juntos, configurar `VITE_LOJA_VIRTUAL_URL` no painel para a URL da loja virtual e `FRETE_ORIGEM_PAINEL` no servidor da loja virtual para a origem exata do painel. Reiniciar ou republicar após alterar variáveis. Nunca colocar o token do Melhor Envio no Vite.

Sem configuração, o checkout segue disponível e o painel informa a pendência. Com o sandbox configurado, a interface identifica a simulação. O servidor bloqueia sandbox no ambiente Vercel de produção.

## Etiqueta pelo sistema interno (16/12/2026)

Em **Pedidos online → Detalhes → Envio**, gestão e atendimento clicam em **Gerar etiqueta**: o site cota um pacote com todas as peças do pedido, a equipe escolhe a modalidade (a de `MELHOR_ENVIO_SERVICOS` aparece primeiro, as outras ficam de reserva), confirma o preço e o site faz carrinho → pagamento com o **saldo da carteira** do Melhor Envio → geração → link de impressão e rastreio. Tudo fica gravado no pedido (`store.online_orders.shipping`) e no histórico. Repetir não cobra duas vezes. Só pedido pago e de verdade (`mode = live`).

- Rota: `POST /api/etiqueta` (ações `cotar`, `comprar`, `atualizar`). O painel manda o login da equipe (token do Supabase Auth); o site confere o usuário no Auth e as funções `store_label_order`/`store_label_save` conferem o papel na loja. Migração em `scripts/sql/etiqueta-2026-12-16.sql`.
- O checkout passou a pedir **CPF** (vai em `address.cpf`, só no banco; o painel não mostra). Para pedidos antigos, o painel pede o CPF na hora.
- Envio sem nota fiscal: declaração de conteúdo (`non_commercial: true`), um produto por item do pedido, seguro pelo total.

Precisa, na Vercel do site (Production):

| Variável | Valor |
|---|---|
| MELHOR_ENVIO_TOKEN | Token novo com as permissões `shipping-calculate`, `cart-read`, `cart-write`, `shipping-checkout`, `shipping-generate`, `shipping-print`, `shipping-tracking` e `orders-read` (o atual só cota) |
| MELHOR_ENVIO_REMETENTE_DOCUMENTO | CPF do titular da conta do Melhor Envio (ou CNPJ, quando houver; com o CNPJ em `src/lib/store.ts` ele é usado) |
| MELHOR_ENVIO_REMETENTE_NOME, _TELEFONE, _RUA, _NUMERO, _COMPLEMENTO, _BAIRRO, _CIDADE, _UF | Opcionais. Padrão: Óticas Olhar Fino, WhatsApp da loja, Rua Barão de Jundiaí, 149, Loja 01, Lapa, São Paulo/SP |

Atenção: a documentação do Melhor Envio diz que a **Loggi só aceita declaração de conteúdo (sem nota) com origem e destino no CE ou RN**. Se a Loggi recusar, o erro aparece no painel e dá para escolher outra modalidade (Correios, Jadlog…). Para usar a Loggi em todo o Brasil, a loja precisa emitir nota fiscal.

## Conferência com a conta

Cotar um pedido de um par e outro de dois pares para o mesmo CEP. Comparar preço e prazo com as mesmas medidas, valores segurados, serviços e volumes no Melhor Envio. Testar também um destino distante e um serviço indisponível. O custo mostrado é o do transporte cotado. O cliente continua vendo frete grátis.

[Referência oficial da cotação](https://docs.melhorenvio.com.br/reference/calculo-de-fretes-por-produtos) · [Permissões do token](https://docs.melhorenvio.com.br/reference/fluxo-de-autoriza%C3%A7%C3%A3o)
