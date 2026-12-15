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
  // Recortes de 12/2026, das fotos tratadas por scripts/tratar_fotos.py (corte 0.012)
  "pompeia-gatinho-verde": { width: 900, height: 314, lenses: [{ x: 218.3, y: 158.8 }, { x: 671.4, y: 158.6 }] },
  "safira-gatinho-metal": { width: 900, height: 302, lenses: [{ x: 235.4, y: 140.5 }, { x: 677.6, y: 142.0 }] },
  "lirio-geometrico": { width: 900, height: 310, lenses: [{ x: 284.5, y: 159.5 }, { x: 701.4, y: 158.7 }] },
  "canela-oval-tartaruga": { width: 900, height: 251, lenses: [{ x: 253.7, y: 131.9 }, { x: 690.0, y: 130.4 }] },
  "mel-gatinho-tartaruga": { width: 900, height: 270, lenses: [{ x: 277.9, y: 137.8 }, { x: 692.7, y: 137.5 }] },
  "ambar-gatinho-tartaruga": { width: 900, height: 313, lenses: [{ x: 227.4, y: 156.0 }, { x: 665.5, y: 158.5 }] },
  "camelia-quadrado-preto-rose": { width: 900, height: 277, lenses: [{ x: 251.4, y: 136.4 }, { x: 649.8, y: 137.5 }] },
  "bruma-gatinho-degrade": { width: 900, height: 308, lenses: [{ x: 216.8, y: 160.6 }, { x: 667.9, y: 163.4 }] },
  "alma-quadrado-cinza": { width: 900, height: 305, lenses: [{ x: 214.0, y: 150.4 }, { x: 659.2, y: 155.1 }] },
  "bossa-browline": { width: 900, height: 322, lenses: [{ x: 209.9, y: 162.6 }, { x: 674.8, y: 163.4 }] },
  "eclipse-quadrado-clip-polarizado": { width: 900, height: 280, lenses: [{ x: 258.3, y: 140.1 }, { x: 650.6, y: 139.5 }] },
  "oceano-retangular-marinho": { width: 900, height: 281, lenses: [{ x: 229.2, y: 142.0 }, { x: 662.9, y: 143.4 }] },
  "lua-redondo-metal": { width: 900, height: 318, lenses: [{ x: 222.4, y: 152.3 }, { x: 670.8, y: 154.5 }] },
  "seda-quadrado-grafite": { width: 900, height: 301, lenses: [{ x: 214.6, y: 154.3 }, { x: 629.4, y: 155.0 }] },
  // Recortes de 15/12/2026 (recortar + limpar + lapidar_provador.py). As outras armações
  // de grau ainda não entraram: a foto de frente tem reflexo ou sombra que o recorte
  // automático não separa da lente. Precisam de uma foto de frente em fundo liso.
  "celeste-quadrado-azul": { width: 835, height: 295, lenses: [{ x: 202.9, y: 151.6 }, { x: 613.0, y: 153.4 }] },
  "magnolia-quadrado-preto": { width: 897, height: 353, lenses: [{ x: 218.4, y: 185.2 }, { x: 668.5, y: 186.1 }] },
  "onix-gatinho-preto": { width: 787, height: 268, lenses: [{ x: 204.8, y: 136.6 }, { x: 587.7, y: 136.2 }] },
  "lume-redondo-degrade": { width: 854, height: 280, lenses: [{ x: 227.8, y: 143.3 }, { x: 638.6, y: 142.7 }] },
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
