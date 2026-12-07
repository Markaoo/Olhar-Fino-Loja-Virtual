/*
 * OPÇÕES DE LENTE (DEMONSTRAÇÃO)
 * A estrutura segue o fluxo combinado com o dono. Os PREÇOS, faixas de grau
 * e prazos são provisórios e precisam ser trocados pelos valores da loja
 * antes de vender. O servidor deve recalcular tudo no checkout real.
 */

export type LensUse = "grau" | "sem-grau" | "leitura" | "armacao";

export interface Option {
  id: string;
  title: string;
  subtitle: string;
  bullets: string[];
  priceCents: number;
  /** Prazo de produção em dias úteis. */
  days: [number, number];
  badge?: string;
}

export const useOptions: { id: LensUse; title: string; subtitle: string; badge?: string }[] = [
  { id: "grau", title: "Lentes com grau", subtitle: "Feitas a partir da sua receita", badge: "Mais escolhido" },
  { id: "sem-grau", title: "Lentes sem grau", subtitle: "Proteção para telas ou uso estético" },
  { id: "leitura", title: "Grau para leitura", subtitle: "Para quem tem dificuldade de ler de perto" },
  { id: "armacao", title: "Somente a armação", subtitle: "Sem lentes. Você pode colocar depois" },
];

export const prescriptionLenses: Option[] = [
  {
    id: "mono-fina",
    title: "Visão simples · fina",
    subtitle: "Monofocal para grau leve",
    bullets: ["Grau entre +3,00 e −3,00", "Proteção UV e antirrisco"],
    priceCents: 15990,
    days: [3, 5],
    badge: "Mais escolhida",
  },
  {
    id: "mono-superfina",
    title: "Visão simples · superfina",
    subtitle: "Monofocal mais fina para grau moderado ou alto",
    bullets: ["Grau entre +6,00 e −6,00", "Proteção UV e antirrisco"],
    priceCents: 34990,
    days: [4, 6],
  },
  {
    id: "multifocal",
    title: "Multifocal",
    subtitle: "Longe, meia distância e perto na mesma lente",
    bullets: ["Para vista cansada (receita com adição)", "Comum a partir dos 40 anos"],
    priceCents: 69990,
    days: [6, 8],
  },
];

/** Campo de visão do multifocal: valor somado ao multifocal base. */
export const multifocalFields: Option[] = [
  {
    id: "campo-essencial",
    title: "Campo essencial",
    subtitle: "Visão clara para o dia a dia",
    bullets: ["Boa nitidez no centro da lente"],
    priceCents: 0,
    days: [6, 8],
  },
  {
    id: "campo-amplo",
    title: "Campo amplo",
    subtitle: "Adaptação mais fácil, laterais menos embaçadas",
    bullets: ["Corredores de visão mais largos"],
    priceCents: 40000,
    days: [6, 8],
    badge: "Recomendado",
  },
  {
    id: "campo-premium",
    title: "Campo premium",
    subtitle: "Tecnologia digital de alta definição",
    bullets: ["Quase sem efeito de flutuação"],
    priceCents: 60000,
    days: [7, 10],
  },
];

/** Tratamentos para lentes com grau e de leitura (somados à lente). */
export const treatments: Option[] = [
  {
    id: "antirreflexo",
    title: "Antirreflexo",
    subtitle: "Tira reflexos e brilhos da lente",
    bullets: ["Visual mais limpo em fotos e à noite"],
    priceCents: 1990,
    days: [3, 5],
  },
  {
    id: "luz-azul",
    title: "Filtro de luz azul + antirreflexo",
    subtitle: "Para quem passa o dia em telas",
    bullets: ["Filtra parte da luz azul-violeta", "Mais conforto no computador e celular"],
    priceCents: 9790,
    days: [3, 5],
    badge: "Mais escolhido",
  },
  {
    id: "fotossensivel",
    title: "Fotossensível",
    subtitle: "Escurece no sol e clareia em ambientes fechados",
    bullets: ["Proteção UVA/UVB", "Inclui filtro de luz azul e antirreflexo"],
    priceCents: 18090,
    days: [6, 8],
  },
];

/** Lentes sem grau (preço completo da lente). */
export const plainLenses: Option[] = [
  {
    id: "plano-luz-azul",
    title: "Filtro de luz azul",
    subtitle: "Proteção para telas, antirreflexo incluso",
    bullets: ["Ideal para o dia a dia no computador"],
    priceCents: 11290,
    days: [3, 5],
    badge: "Mais escolhido",
  },
  {
    id: "plano-antirreflexo",
    title: "Antirreflexo",
    subtitle: "Lente neutra, sem reflexos",
    bullets: ["Visual natural"],
    priceCents: 9090,
    days: [3, 5],
  },
];

/** Lente de leitura (pronta, só o grau positivo). */
export const readingLens: Option = {
  id: "leitura",
  title: "Lente de leitura",
  subtitle: "Mesmo grau nos dois olhos",
  bullets: ["Proteção UV e antirrisco"],
  priceCents: 9990,
  days: [3, 5],
};

export const readingPowers = ["+0,75", "+1,00", "+1,25", "+1,50", "+1,75", "+2,00", "+2,25", "+2,50", "+2,75", "+3,00", "+3,25", "+3,50"];

export type PrescriptionMethod = "digitar" | "whatsapp" | "loja";

export const prescriptionMethods: { id: PrescriptionMethod; title: string; subtitle: string; summary: string }[] = [
  { id: "digitar", title: "Digitar os dados da receita", subtitle: "Preencha os graus como estão no papel", summary: "digitada no site" },
  { id: "whatsapp", title: "Enviar depois pelo WhatsApp", subtitle: "Depois do pedido, é só mandar uma foto da receita", summary: "envio pelo WhatsApp" },
];
// "loja" (levar a receita na loja) saiu em 07/12/2026, quando a retirada deixou de existir. O tipo fica para pedidos antigos.

/** Receita em texto, para o cliente mandar no WhatsApp. */
export function prescriptionText(p: PrescriptionData): string {
  const eye = (label: string, e: EyeValues) =>
    `${label}: esf ${e.sphere || "-"} | cil ${e.cylinder || "-"} | eixo ${e.axis || "-"}${e.addition ? ` | adição ${e.addition}` : ""}`;
  return [eye("OD", p.od), eye("OE", p.oe), p.dp ? `DP: ${p.dp} mm` : ""].filter(Boolean).join("\n   ");
}

export interface EyeValues {
  sphere: string;
  cylinder: string;
  axis: string;
  addition: string;
}

export interface PrescriptionData {
  od: EyeValues;
  oe: EyeValues;
  /** Distância pupilar em mm (obrigatória no multifocal, se souber). */
  dp: string;
}

export const emptyEye: EyeValues = { sphere: "", cylinder: "", axis: "", addition: "" };

/** Configuração escolhida para um item do carrinho. */
export interface LensConfig {
  use: LensUse;
  lensId?: string;
  fieldId?: string;
  treatmentId?: string;
  readingPower?: string;
  prescriptionMethod?: PrescriptionMethod;
  /** Receita digitada. Fica só no navegador do cliente nesta fase. */
  prescription?: PrescriptionData;
}

const all = [...prescriptionLenses, ...multifocalFields, ...treatments, ...plainLenses, readingLens];

export function findOption(id?: string): Option | undefined {
  return id ? all.find((o) => o.id === id) : undefined;
}

/** Linhas de preço das lentes de uma configuração. */
export function lensLines(config: LensConfig): { label: string; priceCents: number }[] {
  switch (config.use) {
    case "armacao":
      return [];
    case "sem-grau": {
      const lens = findOption(config.lensId);
      return lens ? [{ label: `Lente sem grau · ${lens.title}`, priceCents: lens.priceCents }] : [];
    }
    case "leitura": {
      const lines = [{ label: `Lente de leitura ${config.readingPower ?? ""}`.trim(), priceCents: readingLens.priceCents }];
      const t = findOption(config.treatmentId);
      if (t) lines.push({ label: t.title, priceCents: t.priceCents });
      return lines;
    }
    case "grau": {
      const lines: { label: string; priceCents: number }[] = [];
      const lens = findOption(config.lensId);
      if (lens) lines.push({ label: `Lente ${lens.title}`, priceCents: lens.priceCents });
      const field = findOption(config.fieldId);
      if (lens?.id === "multifocal" && field) lines.push({ label: field.title, priceCents: field.priceCents });
      const t = findOption(config.treatmentId);
      if (t) lines.push({ label: t.title, priceCents: t.priceCents });
      return lines;
    }
  }
}

export function lensTotal(config: LensConfig): number {
  return lensLines(config).reduce((sum, line) => sum + line.priceCents, 0);
}

/** Maior prazo de produção entre as opções escolhidas. */
export function productionDays(config: LensConfig): [number, number] | null {
  const ids = [config.lensId, config.fieldId, config.treatmentId];
  if (config.use === "leitura") ids.push(readingLens.id);
  const opts = ids.map(findOption).filter((o): o is Option => Boolean(o));
  if (!opts.length) return null;
  return [Math.max(...opts.map((o) => o.days[0])), Math.max(...opts.map((o) => o.days[1]))];
}

export function lensUseLabel(use: LensUse): string {
  return useOptions.find((u) => u.id === use)?.title ?? use;
}
