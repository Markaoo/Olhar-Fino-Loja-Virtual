-- Preços das armações definidos pelo dono em 15/12/2026.
-- Grau: R$ 149 (promoção no site: com duas, cada uma sai por R$ 99).
-- Sol com marca: R$ 349. Sol sem marca: R$ 149.
-- Os preços deixam de ser "de teste" (demo = false). O produto de teste fica como está.
update store.products set price_cents = 14900, demo = false
where category = 'grau' and slug <> 'produto-teste-1-real';

update store.products set price_cents = case when coalesce(details->>'brand', '') <> '' then 34900 else 14900 end, demo = false
where category = 'sol';

-- PARA VOLTAR aos preços anteriores (backup de 15/12/2026), rode o bloco abaixo:
/*
update store.products p set price_cents = v.price, demo = true
from (values
  ('alma-quadrado-cinza', 28990), ('ambar-gatinho-tartaruga', 28990), ('anastacio-quadrado-champanhe', 26990),
  ('aurora-gatinho-fume', 22990), ('avela-gatinho-marrom', 28990), ('barao-gatinho-preto', 24990),
  ('bossa-browline', 29990), ('brisa-retangular-cinza-cristal', 24990), ('bruma-gatinho-degrade', 26990),
  ('camelia-quadrado-preto-rose', 24990), ('canela-oval-tartaruga', 24990), ('cedro-retangular-marrom', 28990),
  ('celeste-quadrado-azul', 27990), ('cetim-quadrado-nude', 24990), ('dalia-oval-rose', 28990),
  ('eclipse-quadrado-clip-polarizado', 32990), ('horizonte-retangular-meio-aro', 28990), ('iris-gatinho-preto-cristal', 26990),
  ('lapa-gatinho-meio-aro', 29990), ('lirio-geometrico', 27990), ('lua-redondo-metal', 27990),
  ('lume-redondo-degrade', 26990), ('magnolia-quadrado-preto', 24990), ('mel-gatinho-tartaruga', 25990),
  ('nevoa-quadrado-cinza-cristal', 26990), ('oceano-retangular-marinho', 26990), ('onix-gatinho-preto', 28990),
  ('perdizes-gatinho-azul-tartaruga', 34990), ('petala-gatinho', 28990), ('pinheiros-quadrado-cristal', 26990),
  ('pompeia-gatinho-verde', 24990), ('prisma-geometrico-preto-cristal', 27990), ('safira-gatinho-metal', 31990),
  ('seda-quadrado-grafite', 27990), ('sereno-quadrado-degrade', 26990), ('sumare-degrade-verde-rosa', 27990),
  ('vila-gatinho-azul-marinho', 23990), ('vila-romana-gatinho-degrade', 23990), ('areia-quadrado-solar', 23990),
  ('ebano-gatinho-solar', 23990), ('jundiai-oval-sem-aro', 21990), ('mare-quadrado-solar-esportivo', 23990),
  ('siena-quadrado-solar', 25990), ('violeta-redondo-solar', 23990)
) as v(slug, price)
where p.slug = v.slug;
*/
