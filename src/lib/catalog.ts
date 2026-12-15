import { normalize } from "./format";

/*
 * CATÁLOGO
 * Desde 07/12/2026 os produtos vêm do Supabase (store.products e
 * store.product_variants; fotos no bucket público "produtos"), lidos no servidor
 * por src/lib/catalog-server.ts. A lista deste arquivo (localProducts) é só a
 * RESERVA: vale quando o banco não está configurado (desenvolvimento).
 * Ao mudar um produto, mude no banco; aqui só se quiser a reserva igual.
 * Preços e disponibilidade ainda são de demonstração (coluna demo = true).
 */

export const FRAME_SHAPES = ["gatinho", "quadrado", "retangular", "redondo", "oval"] as const;
export type FrameShape = (typeof FRAME_SHAPES)[number];

export const MATERIALS = ["acetato", "nylon", "metal", "misto"] as const;
export type Material = (typeof MATERIALS)[number];

export const CATEGORIES = ["grau", "sol"] as const;
export type Category = (typeof CATEGORIES)[number];

export const AUDIENCES = ["feminino", "masculino", "unissex"] as const;
export type Audience = (typeof AUDIENCES)[number];

export type Availability = "disponivel" | "ultimas" | "encomenda" | "esgotado" | "reservado";

export function unavailable(v: Variant) {
  return v.availability === "esgotado" || v.availability === "reservado";
}

export interface Variant {
  id: string;
  colorName: string;
  /** Cor principal da armação (ilustrações e bordas). */
  swatch: string;
  /** Amostra fiel quando a armação tem mais de uma cor (fundo CSS: degradê, bicolor, tartaruga). */
  swatchStyle?: string;
  availability: Availability;
  /** Fotos em /public, a primeira é a principal. */
  images: string[];
  framePath?: string;
  /** Fotos do giro 360°, em ordem: frente, diagonal, lado, por dentro, outro lado. */
  spin?: string[];
}

/** Personalidade da armação, mostrada junto do giro 360°. */
export interface ProductDetails {
  /** Ocasiões em que ela vai bem (curtas: "Trabalho", "Jantar"). */
  occasions: string[];
  /** Com o que combina (roupa, estilo, tom de pele). */
  pairsWith: string;
  /** O que ela transmite: uma palavra e uma frase. */
  conveys: { word: string; text: string };
  /** Marca, quando a armação é de marca. */
  brand?: string;
  /** Detalhes próprios desta armação (os cartões em volta da foto). Só o que se vê na peça. */
  features?: { title: string; text: string }[];
}

export const SHAPE_LABEL: Record<FrameShape, string> = {
  gatinho: "Gatinho",
  quadrado: "Quadrado",
  retangular: "Retangular",
  redondo: "Redondo",
  oval: "Oval",
};

export const MATERIAL_LABEL: Record<Material, string> = {
  acetato: "Acetato",
  nylon: "Nylon",
  metal: "Metal",
  misto: "Metal e acetato",
};

export const AUDIENCE_LABEL: Record<Audience, string> = {
  feminino: "Feminino",
  masculino: "Masculino",
  unissex: "Unissex",
};

export interface Product {
  slug: string;
  name: string;
  /** Referência gravada na haste (para cruzar com o estoque). */
  ref?: string;
  category: Category;
  shape: FrameShape;
  material: Material;
  audience: Audience;
  priceCents: number;
  /** Medidas da armação em mm; null quando ainda não conferidas. */
  measurements: { lens: number; bridge: number; temple: number } | null;
  description: string;
  variants: Variant[];
  /** Preço e estoque ainda de demonstração. */
  demo: boolean;
  details?: ProductDetails;
}

export const availabilityLabel: Record<Availability, string> = {
  disponivel: "Disponível na loja",
  ultimas: "Últimas unidades",
  encomenda: "Sob encomenda",
  reservado: "Reservado para pagamento",
  esgotado: "Esgotado",
};

/**
 * Fundo da bolinha de cor: o desenho bicolor quando existe, senão a cor sólida.
 * No banco, "{tartaruga}" dentro do desenho vira a textura de tartaruga.
 */
export const swatchBackground = (v: Pick<Variant, "swatch" | "swatchStyle">) =>
  v.swatchStyle ? v.swatchStyle.replaceAll("{tartaruga}", TARTARUGA) : v.swatch;

/* Tartaruga (oncinha): manchas escuras sobre âmbar. */
export const TARTARUGA =
  "radial-gradient(ellipse 14% 10% at 34% 22%, #2b1508 55%, transparent 100%), radial-gradient(ellipse 9% 13% at 61% 33%, #3a1d0b 50%, transparent 100%), radial-gradient(ellipse 16% 9% at 44% 55%, #24110a 55%, transparent 100%), radial-gradient(ellipse 9% 12% at 66% 73%, #3a1d0b 50%, transparent 100%), radial-gradient(ellipse 12% 8% at 37% 82%, #4a2a12 45%, transparent 100%), radial-gradient(ellipse 8% 6% at 53% 41%, #e3a64c 35%, transparent 100%), linear-gradient(160deg, #c98a35, #9a5f22)";

const img = (...names: string[]) => names.map((n) => `/produtos/${n}.jpg`);
const p = (product: Omit<Product, "demo">): Product => ({ ...product, demo: true });

export const localProducts: Product[] = [
  p({
    slug: "perdizes-gatinho-azul-tartaruga",
    name: "Perdizes",
    category: "grau",
    shape: "gatinho",
    material: "acetato",
    audience: "feminino",
    priceCents: 34990,
    measurements: null,
    description: "Gatinho encorpado em acetato tartaruga com as pontas em azul royal. Para quem gosta de óculos que chamam atenção.",
    variants: [{ id: "perdizes-azul-tartaruga", colorName: "Azul com tartaruga", swatch: "#2457B3", swatchStyle: `linear-gradient(90deg, #2457B3 0 27%, transparent 27% 73%, #2457B3 73%), ${TARTARUGA}`, availability: "disponivel", images: img("perdizes-1", "perdizes-2") }],
  }),
  p({
    slug: "lapa-gatinho-meio-aro",
    name: "Lapa",
    ref: "BS83077",
    category: "grau",
    shape: "gatinho",
    material: "misto",
    audience: "feminino",
    priceCents: 29990,
    measurements: { lens: 53, bridge: 16, temple: 140 },
    description: "Meio aro com a parte de cima em preto e ponte dourada com plaquetas. Leve, elegante e discreto.",
    variants: [{ id: "lapa-preto-dourado", colorName: "Preto com dourado", swatch: "#1F1B1A", swatchStyle: "linear-gradient(180deg, #1F1B1A 0 52%, #C9A45C 52%)", availability: "disponivel", images: img("lapa-foto-1", "lapa-foto-2", "lapa-foto-3"), spin: img("lapa-foto-1", "lapa-foto-2", "lapa-foto-3", "lapa-giro-5", "lapa-giro-4") }],
    details: {
      conveys: { word: "Elegância", text: "Meio aro e ponte dourada: sofisticação discreta." },
      occasions: ["Trabalho", "Reuniões", "Jantar"],
      pairsWith: "Preto, branco, alfaiataria e joias douradas.",
      features: [
        { title: "Meio aro", text: "Preto só em cima: a lente fica livre embaixo." },
        { title: "Ponte dourada", text: "Brilho discreto no centro, com plaquetas que se ajustam ao nariz." },
      ],
    },
  }),
  p({
    slug: "sumare-degrade-verde-rosa",
    name: "Sumaré",
    ref: "ISA3342",
    category: "grau",
    shape: "quadrado",
    material: "acetato",
    audience: "feminino",
    priceCents: 27990,
    measurements: { lens: 53, bridge: 18, temple: 143 },
    description: "Degradê do verde-petróleo ao rosé, com as pontas levemente erguidas. Cor sem exagero.",
    variants: [{ id: "sumare-verde-rosa", colorName: "Verde com rosé", swatch: "#1F5E5B", swatchStyle: "linear-gradient(180deg, #1F5E5B 15%, #9E7A88 85%)", availability: "disponivel", images: img("sumare-foto-1", "sumare-foto-2", "sumare-foto-3"), spin: img("sumare-foto-1", "sumare-foto-2", "sumare-foto-3") }],
  }),
  p({
    slug: "barao-gatinho-preto",
    name: "Barão",
    ref: "VS2295",
    category: "grau",
    shape: "gatinho",
    material: "acetato",
    audience: "feminino",
    priceCents: 24990,
    measurements: { lens: 51, bridge: 18, temple: 135 },
    description: "Gatinho clássico em preto brilhante. Combina com tudo e valoriza o olhar.",
    variants: [{ id: "barao-preto", colorName: "Preto", swatch: "#141212", availability: "disponivel", images: img("barao-1", "barao-2") }],
  }),
  p({
    slug: "anastacio-quadrado-champanhe",
    name: "Anastácio",
    category: "grau",
    shape: "quadrado",
    material: "acetato",
    audience: "unissex",
    priceCents: 26990,
    measurements: null,
    description: "Quadrado em acetato translúcido champanhe, da D'Lucca. Clarinho no rosto e fácil de usar.",
    variants: [{ id: "anastacio-champanhe", colorName: "Champanhe translúcido", swatch: "#C9A884", availability: "disponivel", images: img("anastacio-foto-1", "anastacio-foto-2", "anastacio-foto-3"), spin: img("anastacio-foto-1", "anastacio-foto-2", "anastacio-foto-3", "anastacio-giro-5", "anastacio-giro-4") }],
  }),
  p({
    slug: "pinheiros-quadrado-cristal",
    name: "Pinheiros",
    ref: "LG3001",
    category: "grau",
    shape: "quadrado",
    material: "acetato",
    audience: "unissex",
    priceCents: 26990,
    measurements: { lens: 54, bridge: 18, temple: 145 },
    description: "Quadrado em cinza cristal com detalhe preto nos cantos e hastes trabalhadas, da D'Lucca.",
    variants: [{ id: "pinheiros-cristal", colorName: "Cinza cristal", swatch: "#9C9A96", availability: "ultimas", images: img("pinheiros-foto-1", "pinheiros-foto-2", "pinheiros-foto-3"), spin: img("pinheiros-foto-1", "pinheiros-foto-2", "pinheiros-foto-3", "pinheiros-giro-4") }],
  }),
  p({
    slug: "aurora-gatinho-fume",
    name: "Aurora",
    ref: "68297",
    category: "grau",
    shape: "gatinho",
    material: "nylon",
    audience: "feminino",
    priceCents: 22990,
    measurements: { lens: 55, bridge: 17, temple: 145 },
    description: "Gatinho translúcido em fumê acinzentado, com hastes de metal. Leve, em nylon.",
    variants: [{ id: "aurora-fume", colorName: "Fumê translúcido", swatch: "#8D8580", availability: "disponivel", images: img("aurora-foto-1", "aurora-foto-2", "aurora-foto-3"), spin: img("aurora-foto-1", "aurora-foto-2", "aurora-foto-3", "aurora-giro-5", "aurora-giro-4") }],
  }),
  p({
    slug: "pompeia-gatinho-verde",
    name: "Pompeia",
    category: "grau",
    shape: "gatinho",
    material: "nylon",
    audience: "feminino",
    priceCents: 24990,
    measurements: null,
    description: "Gatinho em verde esmeralda, com hastes de metal trabalhado. Um verde fechado e sofisticado.",
    variants: [{ id: "pompeia-verde", colorName: "Verde esmeralda", swatch: "#1D4A3A", availability: "disponivel", images: img("pompeia-foto-1", "pompeia-foto-2", "pompeia-foto-3"), spin: img("pompeia-foto-1", "pompeia-foto-2", "pompeia-foto-3", "pompeia-giro-5", "pompeia-giro-4") }],
    details: {
      conveys: { word: "Autenticidade", text: "Verde esmeralda: cor para quem tem estilo próprio." },
      occasions: ["Criativo", "Eventos", "Passeio"],
      pairsWith: "Branco, dourado, nude e jeans.",
      features: [
        { title: "Verde esmeralda", text: "Um verde fechado e sofisticado." },
        { title: "Metal trabalhado", text: "As hastes têm um detalhe em metal que aparece de perfil." },
      ],
    },
  }),
  p({
    slug: "vila-gatinho-azul-marinho",
    name: "Vila",
    category: "grau",
    shape: "gatinho",
    material: "acetato",
    audience: "feminino",
    priceCents: 23990,
    measurements: { lens: 55, bridge: 18, temple: 145 },
    description: "Gatinho em azul-marinho bem escuro, quase preto. Discreto de longe e diferente de perto.",
    variants: [{ id: "vila-marinho", colorName: "Azul-marinho", swatch: "#1B2340", availability: "disponivel", images: img("vila-1") }],
  }),
  p({
    slug: "vila-romana-gatinho-degrade",
    name: "Vila Romana",
    ref: "SA3014",
    category: "grau",
    shape: "gatinho",
    material: "acetato",
    audience: "feminino",
    priceCents: 23990,
    measurements: { lens: 51, bridge: 17, temple: 144 },
    description: "Gatinho marcado com degradê do preto para o transparente. Dá força ao olhar sem pesar.",
    variants: [{ id: "vila-romana-degrade", colorName: "Preto degradê", swatch: "#3A3533", availability: "ultimas", images: img("vila-romana-1") }],
  }),
  p({
    slug: "jundiai-oval-sem-aro",
    name: "Jundiaí",
    category: "sol",
    shape: "oval",
    material: "metal",
    audience: "unissex",
    priceCents: 21990,
    measurements: null,
    description: "Óculos de sol oval sem aro, com ponte e hastes douradas e lente degradê. Tendência que vai com tudo.",
    variants: [{ id: "jundiai-dourado", colorName: "Dourado com lente degradê", swatch: "#B8924A", availability: "disponivel", images: img("jundiai-foto-1", "jundiai-foto-2", "jundiai-foto-3"), spin: img("jundiai-foto-1", "jundiai-foto-2", "jundiai-foto-3", "jundiai-giro-5", "jundiai-giro-4") }],
  }),
];

export function getProduct(list: Product[], slug: string): Product | undefined {
  return list.find((item) => item.slug === slug);
}

export function getRelated(list: Product[], product: Product, limit = 3): Product[] {
  return list
    .filter((item) => item.slug !== product.slug)
    .sort(
      (a, b) =>
        Number(b.category === product.category) * 2 + Number(b.shape === product.shape) -
        (Number(a.category === product.category) * 2 + Number(a.shape === product.shape)),
    )
    .slice(0, limit);
}

export type SortKey = "relevancia" | "menor-preco" | "maior-preco" | "nome";

export interface CatalogFilters {
  q: string;
  category: Category | "";
  shapes: FrameShape[];
  materials: Material[];
  audience: Audience | "";
  maxPriceCents: number | null;
  sort: SortKey;
}

export function filterProducts(list: Product[], f: CatalogFilters): Product[] {
  const q = normalize(f.q);
  const result = list.filter((item) => {
    if (f.category && item.category !== f.category) return false;
    if (f.shapes.length && !f.shapes.includes(item.shape)) return false;
    if (f.materials.length && !f.materials.includes(item.material)) return false;
    if (f.audience && item.audience !== f.audience && item.audience !== "unissex") return false;
    if (f.maxPriceCents !== null && item.priceCents > f.maxPriceCents) return false;
    if (q) {
      const haystack = normalize(
        [item.name, item.ref ?? "", item.shape, item.material, item.category, item.description, ...item.variants.map((v) => v.colorName)].join(" "),
      );
      if (!q.split(/\s+/).every((word) => haystack.includes(word))) return false;
    }
    return true;
  });

  switch (f.sort) {
    case "menor-preco":
      return result.sort((a, b) => a.priceCents - b.priceCents);
    case "maior-preco":
      return result.sort((a, b) => b.priceCents - a.priceCents);
    case "nome":
      return result.sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
    default:
      return result;
  }
}
