# Campanha da página inicial

Em 06/12/2026, Marcos aprovou a publicação do banner com sua imagem, a frase “A elegância começa no olhar.” e a marca discreta no canto. A versão escolhida é a anterior ao último ajuste de cores, com luz natural mais quente.

O arquivo publicado é `public/campanha/olhar-fino-elegancia.webp`, com 1942 × 809 pixels e aproximadamente 163 KB. É uma campanha gerada com IA a partir da foto fornecida pelo proprietário. Não deve ser utilizada como fotografia técnica de um produto do catálogo.

A página `src/app/page.tsx` usa `next/image` com carregamento antecipado, dimensões explícitas e tamanhos responsivos. No desktop, o banner aparece inteiro. No celular, o enquadramento prioriza rosto e armação, e a frase aparece como texto abaixo da fotografia. A descrição e os botões ficam fora da imagem para preservar sua legibilidade.

Validação realizada com build de produção, conferência visual no desktop e em viewport de 390 × 844, imagem carregada sem rolagem horizontal e navegação do botão “Ver armações” para o catálogo. Checkout e integração financeira não foram alterados.
