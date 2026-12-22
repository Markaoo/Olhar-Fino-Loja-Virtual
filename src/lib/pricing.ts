import { getProduct, type Product, type Variant } from "./catalog";
import {
  lensLines,
  multifocalFields,
  plainLenses,
  prescriptionLenses,
  prescriptionMethods,
  readingPowers,
  treatmentOptions,
  type LensConfig,
} from "./lenses";

/*
 * Preço de cada item, a partir do catálogo. Usado no navegador (carrinho) e
 * no servidor (checkout), para o servidor nunca confiar em preço vindo do cliente.
 * Este arquivo não pode ter "use client": as rotas de servidor importam dele.
 */

export interface CartItem {
  id: string;
  slug: string;
  variantId: string;
  config: LensConfig;
}

export interface ResolvedItem extends CartItem {
  product: Product;
  variant: Variant;
  framePriceCents: number;
  /** Preço cheio da armação quando a promoção está valendo. */
  frameListCents?: number;
  /** A armação está com o preço da oferta R$ 49 (src/lib/promo49.ts). */
  promo49?: boolean;
  lenses: { label: string; priceCents: number }[];
  totalCents: number;
}

/*
 * PROMOÇÃO (dono, 15/12/2026): armação por R$ 99 na compra de duas.
 * Vale para as armações de R$ 149: com duas ou mais delas no pedido, cada uma
 * sai por R$ 99. Calculada aqui para o carrinho e de novo no servidor.
 */
/*
 * Fim da promoção (16/12/2026): o relógio do site conta até esta data e, quando
 * ela passa, a promoção sai de verdade do site, do carrinho e do checkout. O
 * relógio nunca recomeça sozinho. Para prorrogar, mude só esta data (horário de
 * Brasília); para encerrar antes, coloque uma data já passada.
 */
export const FRAME_PROMO = {
  listCents: 14900,
  promoCents: 9900,
  minFrames: 2,
  endsAt: "2026-12-23T23:59:59-03:00",
};

export const FRAME_PROMO_END = new Date(FRAME_PROMO.endsAt).getTime();

export const framePromoActive = (now: number = Date.now()) => now < FRAME_PROMO_END;

export const inFramePromo = (product: Product, now: number = Date.now()) =>
  framePromoActive(now) && product.priceCents === FRAME_PROMO.listCents;

export function applyFramePromo(items: ResolvedItem[], now: number = Date.now()): ResolvedItem[] {
  if (!framePromoActive(now)) return items;
  // Armação já na oferta R$ 49 não entra no "leve duas" (não soma desconto).
  const inPromo = (i: ResolvedItem) => !i.promo49 && inFramePromo(i.product, now);
  const eligible = items.filter(inPromo).length;
  if (eligible < FRAME_PROMO.minFrames) return items;
  return items.map((i) => {
    if (!inPromo(i)) return i;
    const discount = i.framePriceCents - FRAME_PROMO.promoCents;
    return { ...i, frameListCents: i.framePriceCents, framePriceCents: FRAME_PROMO.promoCents, totalCents: i.totalCents - discount };
  });
}

/*
 * Armação de teste (R$ 1,00 no Supabase): as lentes saem de graça nela, para o
 * dono testar a compra de ponta a ponta (Mercado Pago, Melhor Envio, interno)
 * com lente de grau sem pagar o preço da lente. Vale no carrinho e no servidor.
 */
export const TEST_PRODUCT_SLUG = "produto-teste-1-real";
export const freeLenses = (product: { slug: string }) => product.slug === TEST_PRODUCT_SLUG;

/** Linhas de lente do item, já com o preço zerado na armação de teste. */
export function productLensLines(product: { slug: string }, config: LensConfig) {
  const lines = lensLines(config);
  return freeLenses(product) ? lines.map((l) => ({ ...l, priceCents: 0 })) : lines;
}

const has = (list: { id: string }[], id?: string) => Boolean(id && list.some((o) => o.id === id));

/**
 * Confere se a combinação de lentes é válida e devolve só os campos que valem.
 * Devolve null quando falta algo obrigatório (ex.: lente com grau sem tipo de lente).
 */
export function sanitizeConfig(config: LensConfig | undefined, product: Product): LensConfig | null {
  if (!config || typeof config !== "object") return null;
  if (product.category === "sol" || config.use === "armacao") return { use: "armacao" };

  switch (config.use) {
    case "sem-grau":
      return has(plainLenses, config.lensId) ? { use: "sem-grau", lensId: config.lensId } : null;
    case "leitura":
      if (!config.readingPower || !readingPowers.includes(config.readingPower)) return null;
      return {
        use: "leitura",
        readingPower: config.readingPower,
        treatmentId: has(treatmentOptions(), config.treatmentId) ? config.treatmentId : undefined,
      };
    case "grau": {
      if (!has(prescriptionLenses, config.lensId)) return null;
      const multifocal = config.lensId === "multifocal";
      if (multifocal && !has(multifocalFields, config.fieldId)) return null;
      const method = prescriptionMethods.some((m) => m.id === config.prescriptionMethod) ? config.prescriptionMethod : undefined;
      if (!method) return null;
      return {
        use: "grau",
        lensId: config.lensId,
        fieldId: multifocal ? config.fieldId : undefined,
        treatmentId: has(treatmentOptions(config.lensId), config.treatmentId) ? config.treatmentId : undefined,
        prescriptionMethod: method,
        // A receita digitada continua só no navegador; o servidor não a recebe.
        prescription: config.prescription,
      };
    }
    default:
      return null;
  }
}

export function resolveItem(item: CartItem, catalog: Product[]): ResolvedItem | null {
  const product = getProduct(catalog, item.slug);
  if (!product) return null;
  const variant = product.variants.find((v) => v.id === item.variantId);
  if (!variant) return null;
  const lenses = productLensLines(product, item.config);
  return {
    ...item,
    product,
    variant,
    framePriceCents: product.priceCents,
    lenses,
    totalCents: product.priceCents + lenses.reduce((sum, l) => sum + l.priceCents, 0),
  };
}
