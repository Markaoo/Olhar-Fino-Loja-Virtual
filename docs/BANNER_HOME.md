# Campanha da página inicial

Em 06/12/2026, Marcos aprovou a publicação do banner com sua imagem, a frase “A elegância começa no olhar.” e a marca discreta no canto. A versão escolhida é a anterior ao último ajuste de cores, com luz natural mais quente.

O arquivo publicado é `public/campanha/olhar-fino-elegancia.webp`, com 1942 × 809 pixels e aproximadamente 163 KB. É uma campanha gerada com IA a partir da foto fornecida pelo proprietário. Não deve ser utilizada como fotografia técnica de um produto do catálogo.

A página `src/app/page.tsx` usa dimensões explícitas e carregamento imediato. A descrição e os botões ficam fora da imagem para preservar sua legibilidade.

Validação realizada com build de produção, conferência visual no desktop e em viewport de 390 × 844, imagem carregada sem rolagem horizontal e navegação do botão “Ver armações” para o catálogo. Checkout e integração financeira não foram alterados.

## Correção de qualidade e composição mobile

Após a publicação, Marcos relatou perda de qualidade no computador. A inspeção confirmou que o derivado WebP de 163 KB era novamente recomprimido pelo otimizador em qualidade 75. O arquivo original aprovado possui 1942 × 809 pixels. A tentativa de restauração por IA não produziu resolução maior e não foi publicada.

O desktop agora usa `olhar-fino-desktop-original.webp`, codificado sem perdas a partir do PNG aprovado, com 1942 × 809 pixels e aproximadamente 1,33 MB. A imagem não passa novamente pelo otimizador e sua largura visual fica limitada à resolução original. Isso elimina a perda de entrega, mas não acrescenta detalhe nativo para monitores 4K/Retina. Para isso, ainda será necessário um arquivo de origem realmente maior.

O celular usa uma nova composição vertical própria, `olhar-fino-mobile.webp`, com 1122 × 1402 pixels, aproximadamente 1,42 MB, também sem perdas. O elemento `picture` seleciona essa imagem até 599 px. Não há recorte do banner horizontal nem download antecipado do desktop no celular. A frase fica como texto abaixo do retrato. O compromisso desta versão prioriza fidelidade visual sobre o menor tamanho de download.
