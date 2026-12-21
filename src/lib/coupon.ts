import type { ResolvedItem } from "./pricing";

/*
 * Cupons da loja. O desconto é calculado aqui, igual no navegador e no servidor.
 * Sem "use client" e sem importar nada em tempo de execução: a rota /api/checkout
 * e os testes (node --test) importam daqui.
 *
 * PRIMEIRACOMPRA (dono, 18/12/2026): 10% no pedido, por cima da promoção das
 * armações. Quem já tem pedido pago na loja online (mesmo e-mail, CPF ou celular)
 * não pode usar: o servidor confere no banco (store_coupon_first_purchase).
 *
 * DUPLA99 (dono, 20/12/2026): dois óculos de grau, as duas armações por R$ 99
 * (R$ 49,50 cada). Vale para as armações de R$ 149 com lente de grau ("grau":
 * visão simples, multifocal...). Armação sozinha, lente sem grau ou de leitura
 * pronta não entram. Precisa de pelo menos dois itens assim; com mais, cada
 * armação de grau sai por R$ 49,50. As lentes seguem com o preço normal.
 * Não soma com outro cupom (o checkout aceita um cupom por pedido).
 */
export const FIRST_PURCHASE_COUPON = { code: "PRIMEIRACOMPRA", kind: "percent", percent: 10 } as const;
export const PAIR_COUPON = {
  code: "DUPLA99",
  kind: "pair",
  /** Preço cheio das armações que entram (as mesmas da promoção "leve duas"). */
  listCents: 14900,
  frameCents: 4950,
  minItems: 2,
} as const;

export type Coupon = typeof FIRST_PURCHASE_COUPON | typeof PAIR_COUPON;

/*
 * 20/12/2026 (dono): o DUPLA99 ficou confuso e saiu do ar; no lugar entrou a
 * oferta R$ 49 (src/lib/promo49.ts). O código continua aqui para voltar fácil:
 * basta pôr PAIR_COUPON de novo nesta lista.
 */
const COUPONS: Coupon[] = [FIRST_PURCHASE_COUPON];

/** Armação de teste (R$ 1,00): nunca entra em cupom. Mesmo slug de pricing.ts. */
const TEST_SLUG = "produto-teste-1-real";

export const normalizeCoupon = (raw: unknown) =>
  typeof raw === "string" ? raw.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]/gi, "").toUpperCase().slice(0, 30) : "";

/** Devolve o cupom reconhecido ou null. */
export function findCoupon(raw: unknown): Coupon | null {
  const code = normalizeCoupon(raw);
  return COUPONS.find((c) => c.code === code) ?? null;
}

export const couponDiscount = (subtotalCents: number, percent: number) => Math.round((subtotalCents * percent) / 100);

type PricedItem = Pick<ResolvedItem, "totalCents" | "framePriceCents" | "frameListCents" | "config" | "promo49"> & {
  product: Pick<ResolvedItem["product"], "slug" | "priceCents"> & { category?: string };
};

/** O item entra no DUPLA99: armação de R$ 149 com lente de grau. */
export const pairEligible = (item: PricedItem) =>
  !item.promo49 && item.product.priceCents === PAIR_COUPON.listCents && item.config.use === "grau" && item.product.category !== "sol" && item.product.slug !== TEST_SLUG;

export const PAIR_RULE = "O cupom DUPLA99 vale para 2 óculos de grau: duas armações com lente de grau no pedido.";

/**
 * Aplica o cupom aos itens já com a promoção das armações. Devolve os itens com o
 * preço final (a soma bate com o total cobrado) e o desconto, ou o motivo de não valer.
 */
export function applyCoupon<T extends PricedItem>(
  coupon: Coupon,
  items: T[],
): { ok: true; items: T[]; discountCents: number } | { ok: false; error: string } {
  if (coupon.kind === "percent") {
    // Item na oferta R$ 49 não ganha cupom por cima.
    const rest = items.filter((i) => !i.promo49);
    if (!rest.length) return { ok: false, error: `O cupom ${coupon.code} não vale para as armações da oferta de R$ 49.` };
    const subtotal = rest.reduce((sum, i) => sum + i.totalCents, 0);
    const discountCents = couponDiscount(subtotal, coupon.percent);
    const discounted = applyCouponToItems(rest, discountCents);
    let k = 0;
    return { ok: true, items: items.map((i) => (i.promo49 ? i : discounted[k++])), discountCents };
  }
  const eligible = items.filter(pairEligible).length;
  if (eligible < PAIR_COUPON.minItems) {
    const missing = PAIR_COUPON.minItems - eligible;
    return {
      ok: false,
      error: eligible === 0
        ? `${PAIR_RULE} Escolha lentes de grau para as armações.`
        : `${PAIR_RULE} Falta ${missing} óculos de grau no carrinho.`,
    };
  }
  let discountCents = 0;
  const priced = items.map((item) => {
    if (!pairEligible(item)) return item;
    const cut = Math.max(0, item.framePriceCents - PAIR_COUPON.frameCents);
    discountCents += cut;
    return { ...item, frameListCents: item.frameListCents ?? item.framePriceCents, framePriceCents: PAIR_COUPON.frameCents, totalCents: item.totalCents - cut };
  });
  return { ok: true, items: priced, discountCents };
}

/** Frase curta do cupom aplicado, para o checkout. */
export const couponLabel = (coupon: Coupon) =>
  coupon.kind === "percent"
    ? `${coupon.percent}% de desconto na primeira compra.`
    : "2 armações de grau por R$ 99 (R$ 49,50 cada).";

/**
 * Espalha o desconto pelos itens (proporcional ao valor de cada um; a sobra de
 * centavos fica no último), para a soma dos itens bater com o total cobrado.
 */
export function applyCouponToItems<T extends { totalCents: number }>(items: T[], discountCents: number): T[] {
  const subtotal = items.reduce((sum, i) => sum + i.totalCents, 0);
  if (!discountCents || !subtotal) return items;
  let left = discountCents;
  return items.map((item, index) => {
    const cut = index === items.length - 1 ? left : Math.floor((discountCents * item.totalCents) / subtotal);
    left -= cut;
    return { ...item, totalCents: item.totalCents - cut };
  });
}
