import type { ResolvedItem } from "./pricing";

/*
 * Cupom de primeira compra (dono, 18/12/2026): PRIMEIRACOMPRA dá 10% no pedido.
 * Vale por cima da promoção das armações. Quem já tem pedido pago na loja online
 * (mesmo e-mail, CPF ou celular) não pode usar: o servidor confere no banco
 * (store_coupon_first_purchase). O desconto é calculado aqui, igual no navegador
 * e no servidor. Sem "use client": a rota /api/checkout importa daqui.
 */
export const FIRST_PURCHASE_COUPON = { code: "PRIMEIRACOMPRA", percent: 10 };

export const normalizeCoupon = (raw: unknown) =>
  typeof raw === "string" ? raw.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]/gi, "").toUpperCase().slice(0, 30) : "";

/** Devolve o cupom reconhecido ou null. */
export function findCoupon(raw: unknown) {
  return normalizeCoupon(raw) === FIRST_PURCHASE_COUPON.code ? FIRST_PURCHASE_COUPON : null;
}

export const couponDiscount = (subtotalCents: number, percent: number) => Math.round((subtotalCents * percent) / 100);

/**
 * Espalha o desconto pelos itens (proporcional ao valor de cada um; a sobra de
 * centavos fica no último), para a soma dos itens bater com o total cobrado.
 */
export function applyCouponToItems(items: ResolvedItem[], discountCents: number): ResolvedItem[] {
  const subtotal = items.reduce((sum, i) => sum + i.totalCents, 0);
  if (!discountCents || !subtotal) return items;
  let left = discountCents;
  return items.map((item, index) => {
    const cut = index === items.length - 1 ? left : Math.floor((discountCents * item.totalCents) / subtotal);
    left -= cut;
    return { ...item, totalCents: item.totalCents - cut };
  });
}
