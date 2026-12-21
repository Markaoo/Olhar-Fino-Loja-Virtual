/*
 * OFERTA R$ 49 (dono, 20/12/2026): armações selecionadas de R$ 149 por R$ 49,
 * na compra do óculos de grau (armação + lente de grau). Quem entra pela página
 * /oferta tem 20 minutos para fechar a compra. O relógio é de cada pessoa e fica
 * guardado num cookie assinado pelo servidor (src/lib/promo49-token.ts): o F5
 * não recomeça a contagem. Quando o tempo acaba, a armação volta ao preço normal
 * no carrinho e no checkout, e o servidor também deixa de dar o desconto.
 *
 * Sem "use client" e sem importar nada em tempo de execução: o servidor, o
 * navegador e os testes (node --test) usam este arquivo.
 *
 * Para mudar as armações da oferta, edite PROMO49_SLUGS.
 */
export const PROMO49 = {
  frameCents: 4900,
  listCents: 14900,
  minutes: 20,
  /** Folga do servidor para o pedido enviado no último segundo chegar a tempo. */
  graceMs: 2 * 60_000,
  path: "/oferta",
} as const;

export const PROMO49_MS = PROMO49.minutes * 60_000;

/** Armações que entram na oferta (todas de grau, de R$ 149). */
export const PROMO49_SLUGS: readonly string[] = [
  "cetim-quadrado-nude",
  "canela-oval-tartaruga",
  "dalia-oval-rose",
  "pompeia-gatinho-verde",
  "lapa-gatinho-meio-aro",
  "prisma-geometrico-preto-cristal",
  "nevoa-quadrado-cinza-cristal",
  "vila-gatinho-azul-marinho",
  "sereno-quadrado-degrade",
  "anastacio-quadrado-champanhe",
  "bruma-gatinho-degrade",
  "seda-quadrado-grafite",
  "ambar-gatinho-tartaruga",
  "perdizes-gatinho-azul-tartaruga",
  "barao-gatinho-preto",
  "camelia-quadrado-preto-rose",
  "lirio-geometrico",
  "onix-gatinho-preto",
  "sumare-degrade-verde-rosa",
  "bossa-browline",
  "aurora-gatinho-fume",
  "mel-gatinho-tartaruga",
  "lume-redondo-degrade",
  "oceano-retangular-marinho",
  "pinheiros-quadrado-cristal",
  "magnolia-quadrado-preto",
  "safira-gatinho-metal",
  "horizonte-retangular-meio-aro",
  "brisa-retangular-cinza-cristal",
  "cedro-retangular-marrom",
  "celeste-quadrado-azul",
  "vila-romana-gatinho-degrade",
  "alma-quadrado-cinza",
  "lua-redondo-metal",
];

type PromoProduct = { slug: string; priceCents: number; category?: string };

/** A armação está na oferta (sem olhar a lente escolhida). */
export const promo49Product = (product: PromoProduct) =>
  product.priceCents === PROMO49.listCents && product.category !== "sol" && PROMO49_SLUGS.includes(product.slug);

/** O item ganha o preço da oferta: armação da lista com lente de grau. */
export const promo49Eligible = (item: { product: PromoProduct; config: { use: string } }) =>
  promo49Product(item.product) && item.config.use === "grau";

/** A oferta ainda vale para quem começou em `endsAt` (com folga opcional). */
export const promo49Open = (endsAt: number | null | undefined, now: number = Date.now(), graceMs = 0) =>
  typeof endsAt === "number" && now < endsAt + graceMs;

/**
 * Põe o preço da oferta nos itens que entram. `active` diz se o relógio da pessoa
 * ainda está correndo. Marca o item com promo49 para a promoção "leve duas" e os
 * cupons não somarem desconto em cima.
 */
export function applyPromo49<
  T extends { product: PromoProduct; config: { use: string }; framePriceCents: number; frameListCents?: number; totalCents: number; promo49?: boolean },
>(items: T[], active: boolean): T[] {
  if (!active) return items;
  return items.map((item) => {
    if (!promo49Eligible(item)) return item;
    const cut = Math.max(0, item.framePriceCents - PROMO49.frameCents);
    return { ...item, promo49: true, frameListCents: item.frameListCents ?? item.framePriceCents, framePriceCents: PROMO49.frameCents, totalCents: item.totalCents - cut };
  });
}
