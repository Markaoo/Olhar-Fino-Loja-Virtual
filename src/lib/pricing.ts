import { getProduct, type Product, type Variant } from "./catalog";
import {
  lensLines,
  lensTotal,
  multifocalFields,
  plainLenses,
  prescriptionLenses,
  prescriptionMethods,
  readingPowers,
  treatments,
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
  lenses: { label: string; priceCents: number }[];
  totalCents: number;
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
        treatmentId: has(treatments, config.treatmentId) ? config.treatmentId : undefined,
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
        treatmentId: has(treatments, config.treatmentId) ? config.treatmentId : undefined,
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
  return {
    ...item,
    product,
    variant,
    framePriceCents: product.priceCents,
    lenses: lensLines(item.config),
    totalCents: product.priceCents + lensTotal(item.config),
  };
}
