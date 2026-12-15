-- Detalhes próprios de cada armação (cartões em volta da foto na página do produto).
-- Só o que se vê na peça ou está na descrição: nada de garantia, prazo ou proteção.
-- Rodado em 15/12/2026. Para mudar um texto, rode de novo só a linha dela.
update store.products p
set details = jsonb_set(coalesce(p.details, '{}'::jsonb), '{features}', f.features::jsonb)
from (values
  ('alma-quadrado-cinza', '[{"title":"Quadrado arredondado","text":"Nem reto demais nem redondo: assenta bem em quase todo rosto."},{"title":"Cinza translúcido","text":"Deixa passar a luz e não pesa no visual, mesmo sendo acetato."}]'),
  ('ambar-gatinho-tartaruga', '[{"title":"Tartaruga escura","text":"Tom quente e profundo, que combina com tudo e esquenta o rosto."},{"title":"Pontas na medida","text":"Erguidas sem exagero, para levantar o olhar com discrição."}]'),
  ('anastacio-quadrado-champanhe', '[{"title":"Champanhe translúcido","text":"Um tom claro que ilumina o rosto e quase some de longe."},{"title":"Linhas suaves","text":"Quadrado fácil de usar no dia a dia, para homens e mulheres."}]'),
  ('areia-quadrado-solar', '[{"title":"Lente marrom degradê","text":"Mais escura em cima e clara embaixo, em tom quente."},{"title":"Detalhe metálico","text":"Um brilho discreto nas hastes, sobre o cristal pêssego."}]'),
  ('aurora-gatinho-fume', '[{"title":"Hastes de metal","text":"Finas e leves, em contraste com a frente translúcida."},{"title":"Fumê translúcido","text":"Cinza suave que deixa o rosto à mostra."}]'),
  ('avela-gatinho-marrom', '[{"title":"Gatinho arredondado","text":"Pontas suaves, sem cantos marcados."},{"title":"Marrom translúcido","text":"Tom de avelã quente, que deixa passar a luz."}]'),
  ('barao-gatinho-preto', '[{"title":"Preto brilhante","text":"Acabamento polido que reflete a luz."},{"title":"Desenho clássico","text":"O gatinho que valoriza o olhar desde sempre."}]'),
  ('bossa-browline', '[{"title":"Estilo browline","text":"Acetato preto em cima, desenhando a sobrancelha."},{"title":"Plaquetas ajustáveis","text":"O aro de metal grafite tem plaquetas que se ajustam ao nariz."}]'),
  ('brisa-retangular-cinza-cristal', '[{"title":"Cinza cristal","text":"Transparente e discreto, quase some no rosto."},{"title":"Detalhe metálico","text":"Um brilho sutil nas hastes."}]'),
  ('bruma-gatinho-degrade', '[{"title":"Do preto ao cristal","text":"Firme no alto e se dissolve em transparência embaixo."},{"title":"Marca sem pesar","text":"O preto desenha o olhar; o cristal deixa o rosto leve."}]'),
  ('camelia-quadrado-preto-rose', '[{"title":"Rosé translúcido","text":"Preto no alto e rosé suave embaixo."},{"title":"Hastes rosé","text":"A cor continua nas laterais, em tom delicado."}]'),
  ('canela-oval-tartaruga', '[{"title":"Curvas ovais","text":"Formas arredondadas que suavizam traços marcados."},{"title":"Tartaruga em nylon","text":"Leve e confortável para usar o dia inteiro."}]'),
  ('cedro-retangular-marrom', '[{"title":"Linhas retas","text":"Acompanha o rosto sem chamar atenção demais."},{"title":"Marrom translúcido","text":"Tom de madeira que deixa passar a luz."}]'),
  ('celeste-quadrado-azul', '[{"title":"Azul acinzentado","text":"Translúcido e diferente, sem ser chamativo."},{"title":"Detalhe dourado","text":"Um acento dourado nas hastes."}]'),
  ('cetim-quadrado-nude', '[{"title":"Degradê nude","text":"Mais fechado em cima, clareando até o cristal."},{"title":"Leveza do nylon","text":"Delicado no rosto e confortável para o dia todo."}]'),
  ('dalia-oval-rose', '[{"title":"Curvas redondas","text":"Formato oval suave, de visual romântico."},{"title":"Rosé amadeirado","text":"Um rosé quente, com fundo de madeira."}]'),
  ('ebano-gatinho-solar', '[{"title":"Pontas marcadas","text":"Gatinho com cantos bem desenhados."},{"title":"Lente escura","text":"Frente em acetato preto, para dias de sol forte."}]'),
  ('eclipse-quadrado-clip-polarizado', '[{"title":"Clip solar polarizado","text":"Encaixa na frente e transforma o óculos de grau em óculos de sol."},{"title":"Nylon café","text":"Leve, em tom de café, para usar todo dia."}]'),
  ('horizonte-retangular-meio-aro', '[{"title":"Meio aro","text":"Metal só em cima: a lente fica livre embaixo."},{"title":"Ponteiras em acetato","text":"Hastes em metal preto fosco com pontas em acetato."}]'),
  ('iris-gatinho-preto-cristal', '[{"title":"Preto no alto","text":"Desenha a sobrancelha e abre o olhar."},{"title":"Cristal embaixo","text":"A parte transparente deixa o conjunto leve."}]'),
  ('jundiai-oval-sem-aro', '[{"title":"Sem aro","text":"Lentes livres, presas pela ponte e pelas hastes douradas."},{"title":"Lente degradê","text":"Mais escura em cima, clareando embaixo."}]'),
  ('lapa-gatinho-meio-aro', '[{"title":"Meio aro","text":"Preto só em cima: a lente fica livre embaixo."},{"title":"Ponte dourada","text":"Brilho discreto no centro, com plaquetas que se ajustam ao nariz."}]'),
  ('lirio-geometrico', '[{"title":"Recorte geométrico","text":"Cantos marcados que dão presença sem peso."},{"title":"Hastes trabalhadas","text":"Detalhe nas laterais, em três cores."}]'),
  ('lua-redondo-metal', '[{"title":"Metal fino","text":"Redondo em metal preto, leve e discreto."},{"title":"Plaquetas ajustáveis","text":"Ajustam ao nariz para a armação ficar no lugar."}]'),
  ('lume-redondo-degrade', '[{"title":"Inspiração vintage","text":"Redondo com preto no alto e cristal embaixo."},{"title":"Detalhe metálico","text":"Um acento de metal nas laterais."}]'),
  ('magnolia-quadrado-preto', '[{"title":"Quadrado amplo","text":"Formato grande, de presença marcante."},{"title":"Leve no uso","text":"Mesmo grande, o nylon não pesa no rosto."}]'),
  ('mare-quadrado-solar-esportivo', '[{"title":"Lente azul","text":"Combina com a frente azul-marinho."},{"title":"Detalhe vermelho","text":"Nas hastes, no estilo esportivo."}]'),
  ('mel-gatinho-tartaruga', '[{"title":"Tartaruga mel","text":"Um tom de tartaruga quente e mais claro."},{"title":"Detalhe dourado","text":"Brilho discreto nas hastes."}]'),
  ('nevoa-quadrado-cinza-cristal', '[{"title":"Cinza cristal","text":"Transparente e calmo, moderno sem exagero."},{"title":"Hastes no mesmo tom","text":"A cor da frente continua nas laterais."}]'),
  ('oceano-retangular-marinho', '[{"title":"Azul-marinho","text":"Discreto de longe, com cor de perto."},{"title":"Linhas limpas","text":"Sem enfeites, com hastes na mesma cor."}]'),
  ('onix-gatinho-preto', '[{"title":"Pontas marcadas","text":"Gatinho com as pontas bem desenhadas."},{"title":"Preto clássico","text":"Acetato preto que nunca sai de moda."}]'),
  ('perdizes-gatinho-azul-tartaruga', '[{"title":"Pontas em azul royal","text":"O azul aparece nas pontas do gatinho."},{"title":"Acetato encorpado","text":"Tartaruga grosso, para quem gosta de óculos que aparecem."}]'),
  ('petala-gatinho', '[{"title":"Frente ampla","text":"Gatinho de frente larga e hastes finas."},{"title":"Cristal ou rosé","text":"Duas cores claras, para iluminar o rosto."}]'),
  ('pinheiros-quadrado-cristal', '[{"title":"Cantos pretos","text":"Detalhe preto nos cantos do cinza cristal."},{"title":"Hastes trabalhadas","text":"Laterais com acabamento próprio."}]'),
  ('pompeia-gatinho-verde', '[{"title":"Verde esmeralda","text":"Um verde fechado e sofisticado."},{"title":"Metal trabalhado","text":"As hastes têm um detalhe em metal que aparece de perfil."}]'),
  ('prisma-geometrico-preto-cristal', '[{"title":"Oito lados","text":"Geométrico facetado, preto em cima e cristal embaixo."},{"title":"Hastes encorpadas","text":"Laterais firmes, que completam o desenho."}]'),
  ('safira-gatinho-metal', '[{"title":"Pedra azul","text":"Uma pedra em cada lateral, como uma joia."},{"title":"Dourado com preto","text":"Metal dourado com o aro de baixo em preto."}]'),
  ('seda-quadrado-grafite', '[{"title":"Acabamento brilhante","text":"Grafite translúcido polido, de linhas limpas."},{"title":"Leveza do nylon","text":"Leve no rosto para usar o dia inteiro."}]'),
  ('sereno-quadrado-degrade', '[{"title":"Ponte alta","text":"Um desenho de ponte que se destaca no centro."},{"title":"Do preto ao cinza","text":"Degradê translúcido com detalhe metálico."}]'),
  ('siena-quadrado-solar', '[{"title":"Tartaruga com marinho","text":"Frente tartaruga e hastes azul-marinho com detalhe dourado."},{"title":"Lente degradê","text":"Mais escura em cima, clareando embaixo."}]'),
  ('sumare-degrade-verde-rosa', '[{"title":"Verde que vira rosé","text":"O verde-petróleo clareia até o rosé, de cima para baixo."},{"title":"Pontas erguidas","text":"Um toque de gatinho no quadrado."}]'),
  ('vila-gatinho-azul-marinho', '[{"title":"Marinho quase preto","text":"Discreto de longe, diferente de perto."},{"title":"Cor na própria peça","text":"No acetato a cor faz parte do material, não é pintura."}]'),
  ('vila-romana-gatinho-degrade', '[{"title":"Do preto ao transparente","text":"Firme em cima e leve embaixo."},{"title":"Gatinho marcado","text":"Pontas desenhadas que dão força ao olhar."}]'),
  ('violeta-redondo-solar', '[{"title":"Violeta ao rosé","text":"A cor muda suavemente ao longo do acetato."},{"title":"Hastes metálicas","text":"Formato grande e arredondado, com lente degradê."}]')
) as f(slug, features)
where p.slug = f.slug::text and p.details is not null
returning p.slug;
