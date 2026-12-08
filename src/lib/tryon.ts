import type { Product } from "./catalog";

/*
 * PROVADOR VIRTUAL
 * Cada armação do provador é a frente recortada da foto real da loja
 * (scripts/recortar_provador.py), com as lentes vazadas. As âncoras são o centro
 * de cada lente no recorte, em pixels; o provador encaixa a distância entre elas
 * na medida da armação (lente + ponte, em mm) e no tamanho do rosto.
 * Para incluir uma armação: rode o script com a foto de frente e copie a saída aqui.
 */

export interface TryOnAsset {
  src: string;
  width: number;
  height: number;
  /** Centro da lente da esquerda e da direita da foto (lado direito e esquerdo de quem usa). */
  lenses: [{ x: number; y: number }, { x: number; y: number }];
}

const assets: Record<string, Omit<TryOnAsset, "src">> = {
  "perdizes-gatinho-azul-tartaruga": { width: 900, height: 335, lenses: [{ x: 213.1, y: 164.5 }, { x: 635.4, y: 167.5 }] },
  "sumare-degrade-verde-rosa": { width: 900, height: 328, lenses: [{ x: 228.1, y: 156.2 }, { x: 682.7, y: 155.2 }] },
  "barao-gatinho-preto": { width: 900, height: 334, lenses: [{ x: 210.5, y: 154.9 }, { x: 670.2, y: 160.9 }] },
  "anastacio-quadrado-champanhe": { width: 900, height: 323, lenses: [{ x: 206.6, y: 149.4 }, { x: 656.0, y: 154.1 }] },
  "pinheiros-quadrado-cristal": { width: 900, height: 347, lenses: [{ x: 236.1, y: 163.7 }, { x: 699.9, y: 165.3 }] },
  "vila-romana-gatinho-degrade": { width: 900, height: 358, lenses: [{ x: 231.4, y: 179.0 }, { x: 676.2, y: 179.8 }] },
};

/** Medida padrão quando a armação ainda não teve a gravação da haste conferida. */
const DEFAULT_MM = { lens: 52, bridge: 18 };

export interface TryOnFrame {
  slug: string;
  name: string;
  colorName: string;
  priceCents: number;
  demo: boolean;
  thumb: string;
  asset: TryOnAsset;
  /** Distância entre os centros das lentes, em mm (lente + ponte). */
  centerDistanceMm: number;
  measured: boolean;
}

export function getTryOnAsset(slug: string): TryOnAsset | undefined {
  const a = assets[slug];
  return a && { ...a, src: `/provador/armacoes/${slug}.webp` };
}

export const hasTryOn = (slug: string) => slug in assets;

function toFrame(product: Product): TryOnFrame | null {
  const asset = getTryOnAsset(product.slug);
  if (!asset) return null;
  const mm = product.measurements ?? DEFAULT_MM;
  return {
    slug: product.slug,
    name: product.name,
    colorName: product.variants[0].colorName,
    priceCents: product.priceCents,
    demo: product.demo,
    thumb: product.variants[0].images[0],
    asset,
    centerDistanceMm: mm.lens + mm.bridge,
    measured: Boolean(product.measurements),
  };
}

/** Armações do catálogo que têm recorte para o provador. */
export const tryOnFrames = (catalog: Product[]): TryOnFrame[] =>
  catalog.map(toFrame).filter((f): f is TryOnFrame => f !== null);
