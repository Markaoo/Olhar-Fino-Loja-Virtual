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
  // Primeiros recortes (06/12/2026): armações que ainda não vieram no lote corrigido.
  "perdizes-gatinho-azul-tartaruga": { width: 900, height: 335, lenses: [{ x: 213.1, y: 164.5 }, { x: 635.4, y: 167.5 }] },
  "barao-gatinho-preto": { width: 900, height: 334, lenses: [{ x: 210.5, y: 154.9 }, { x: 670.2, y: 160.9 }] },
  "vila-romana-gatinho-degrade": { width: 900, height: 358, lenses: [{ x: 231.4, y: 179.0 }, { x: 676.2, y: 179.8 }] },
  // Lote corrigido de 16/12/2026 (46 fotos de frente já recortadas, lentes vazadas ou
  // com a cor da lente de sol). Convertidas por scripts/provador_lote.py: corte no
  // contorno, 900 px de largura, âncora = centro do vão de cada lente.
  "alma-quadrado-cinza": { width: 900, height: 308, lenses: [{ x: 206.5, y: 153.5 }, { x: 666.0, y: 155.5 }] },
  "ambar-gatinho-tartaruga": { width: 900, height: 314, lenses: [{ x: 214.0, y: 161.0 }, { x: 678.0, y: 161.5 }] },
  "anastacio-quadrado-champanhe": { width: 900, height: 309, lenses: [{ x: 222.0, y: 158.5 }, { x: 685.0, y: 157.5 }] },
  "areia-quadrado-solar": { width: 900, height: 310, lenses: [{ x: 218.0, y: 158.0 }, { x: 671.0, y: 159.5 }] },
  "aurora-gatinho-fume": { width: 900, height: 323, lenses: [{ x: 217.5, y: 165.5 }, { x: 689.0, y: 164.5 }] },
  "avela-gatinho-marrom": { width: 900, height: 304, lenses: [{ x: 214.0, y: 157.5 }, { x: 681.0, y: 158.5 }] },
  "bossa-browline": { width: 900, height: 316, lenses: [{ x: 213.0, y: 165.5 }, { x: 680.5, y: 166.0 }] },
  "brisa-retangular-cinza-cristal": { width: 900, height: 277, lenses: [{ x: 219.5, y: 139.5 }, { x: 683.5, y: 139.0 }] },
  "bruma-gatinho-degrade": { width: 900, height: 309, lenses: [{ x: 218.0, y: 162.0 }, { x: 679.5, y: 164.0 }] },
  "camelia-quadrado-preto-rose": { width: 900, height: 325, lenses: [{ x: 209.0, y: 163.0 }, { x: 685.5, y: 164.5 }] },
  "canela-oval-tartaruga": { width: 900, height: 266, lenses: [{ x: 231.0, y: 132.0 }, { x: 690.5, y: 131.5 }] },
  "cedro-retangular-marrom": { width: 900, height: 243, lenses: [{ x: 224.0, y: 120.5 }, { x: 674.0, y: 120.5 }] },
  "celeste-quadrado-azul": { width: 900, height: 320, lenses: [{ x: 214.5, y: 165.5 }, { x: 676.0, y: 166.0 }] },
  "cetim-quadrado-nude": { width: 900, height: 324, lenses: [{ x: 214.5, y: 165.5 }, { x: 679.0, y: 165.0 }] },
  "dalia-oval-rose": { width: 900, height: 254, lenses: [{ x: 211.0, y: 127.5 }, { x: 673.0, y: 127.5 }] },
  "ebano-gatinho-solar": { width: 900, height: 288, lenses: [{ x: 234.5, y: 154.0 }, { x: 667.0, y: 154.0 }] },
  "eclipse-quadrado-clip-polarizado": { width: 900, height: 325, lenses: [{ x: 225.0, y: 165.0 }, { x: 689.0, y: 161.0 }] },
  "horizonte-retangular-meio-aro": { width: 900, height: 268, lenses: [{ x: 218.5, y: 136.5 }, { x: 682.5, y: 135.5 }] },
  "iris-gatinho-preto-cristal": { width: 900, height: 333, lenses: [{ x: 228.0, y: 171.0 }, { x: 685.5, y: 172.5 }] },
  "jundiai-oval-sem-aro": { width: 900, height: 214, lenses: [{ x: 208.0, y: 108.0 }, { x: 689.0, y: 107.0 }] },
  "lapa-gatinho-meio-aro": { width: 900, height: 289, lenses: [{ x: 214.5, y: 150.5 }, { x: 693.5, y: 145.5 }] },
  "lirio-geometrico": { width: 900, height: 332, lenses: [{ x: 232.0, y: 174.0 }, { x: 688.0, y: 171.5 }] },
  "lua-redondo-metal": { width: 900, height: 315, lenses: [{ x: 214.5, y: 156.0 }, { x: 681.0, y: 158.0 }] },
  "lume-redondo-degrade": { width: 900, height: 299, lenses: [{ x: 234.0, y: 153.0 }, { x: 684.0, y: 151.5 }] },
  "magnolia-quadrado-preto": { width: 900, height: 360, lenses: [{ x: 215.5, y: 188.0 }, { x: 681.5, y: 189.5 }] },
  "mare-quadrado-solar-esportivo": { width: 900, height: 344, lenses: [{ x: 219.0, y: 174.5 }, { x: 683.5, y: 174.5 }] },
  "mel-gatinho-tartaruga": { width: 900, height: 288, lenses: [{ x: 239.5, y: 146.5 }, { x: 684.5, y: 145.5 }] },
  "nevoa-quadrado-cinza-cristal": { width: 900, height: 307, lenses: [{ x: 233.0, y: 159.0 }, { x: 682.0, y: 158.5 }] },
  "oceano-retangular-marinho": { width: 900, height: 285, lenses: [{ x: 218.0, y: 143.0 }, { x: 678.0, y: 142.5 }] },
  "onix-gatinho-preto": { width: 900, height: 312, lenses: [{ x: 227.0, y: 158.0 }, { x: 687.0, y: 157.0 }] },
  "petala-gatinho": { width: 900, height: 329, lenses: [{ x: 219.0, y: 173.5 }, { x: 669.5, y: 171.5 }] },
  "pinheiros-quadrado-cristal": { width: 900, height: 319, lenses: [{ x: 213.0, y: 164.0 }, { x: 688.0, y: 163.0 }] },
  "pompeia-gatinho-verde": { width: 900, height: 319, lenses: [{ x: 213.0, y: 164.0 }, { x: 677.0, y: 165.0 }] },
  "prisma-geometrico-preto-cristal": { width: 900, height: 304, lenses: [{ x: 231.0, y: 163.0 }, { x: 669.0, y: 163.0 }] },
  "safira-gatinho-metal": { width: 900, height: 327, lenses: [{ x: 204.5, y: 163.0 }, { x: 693.5, y: 163.5 }] },
  "seda-quadrado-grafite": { width: 900, height: 323, lenses: [{ x: 224.0, y: 167.0 }, { x: 683.5, y: 168.0 }] },
  "sereno-quadrado-degrade": { width: 900, height: 301, lenses: [{ x: 216.0, y: 157.5 }, { x: 674.0, y: 157.0 }] },
  "siena-quadrado-solar": { width: 900, height: 355, lenses: [{ x: 220.0, y: 183.0 }, { x: 680.5, y: 183.5 }] },
  "sumare-degrade-verde-rosa": { width: 900, height: 312, lenses: [{ x: 218.5, y: 158.5 }, { x: 684.5, y: 160.0 }] },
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

/** Slugs de todas as armações com recorte (usado nos testes). */
export const tryOnSlugs = () => Object.keys(assets);

/**
 * Desenha a frente da armação com o ponto médio das lentes na origem do contexto.
 * O destino é sempre o tamanho do recorte de referência (asset.width × asset.height),
 * o mesmo espaço das âncoras. Sem esse tamanho explícito, o navegador usa a dimensão
 * intrínseca da imagem: se ela vier menor (no iPhone uma miniatura da mesma URL pode
 * ser reaproveitada), a armação sai pequena e deslocada para o canto (Aurora, 17/12/2026).
 */
export function drawFront(
  ctx: Pick<CanvasRenderingContext2D, "drawImage">,
  img: CanvasImageSource,
  asset: Pick<TryOnAsset, "width" | "height" | "lenses">,
) {
  const [a, b] = asset.lenses;
  ctx.drawImage(img, -(a.x + b.x) / 2, -(a.y + b.y) / 2, asset.width, asset.height);
}

/** Imagem carregada de verdade: `complete` também é true para imagem quebrada (erro de rede). */
export const imageReady = (img: { complete: boolean; naturalWidth: number; naturalHeight: number }) =>
  img.complete && img.naturalWidth > 0 && img.naturalHeight > 0;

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
