/*
 * OPÇÕES DE LENTE
 * A estrutura segue o fluxo combinado com o dono. Lentes de grau, tratamentos e
 * multifocal com preços confirmados pelo dono em 15/12/2026; faixas de grau e
 * prazos seguem como referência. O servidor recalcula tudo no checkout.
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
  /** A lente já inclui o tratamento (antirreflexo ou luz azul sem custo). */
  includesTreatment?: boolean;
}

export const useOptions: { id: LensUse; title: string; subtitle: string; badge?: string }[] = [
  { id: "grau", title: "Lentes com grau", subtitle: "Feitas a partir da sua receita", badge: "Mais escolhido" },
  { id: "sem-grau", title: "Lentes sem grau", subtitle: "Proteção para telas ou uso estético" },
  { id: "leitura", title: "Grau para leitura", subtitle: "Para quem tem dificuldade de ler de perto" },
  { id: "armacao", title: "Somente a armação", subtitle: "Sem lentes. Você pode colocar depois" },
];

/*
 * Lentes de visão simples em três níveis (preços do dono, 15/12/2026):
 * Basic R$ 149,99 + tratamento; Plus (fina) R$ 349 + tratamento;
 * Premium (superfina) R$ 599 com tratamento incluso. Multifocal mantém o preço
 * e também inclui o tratamento.
 */
export const prescriptionLenses: Option[] = [
  {
    id: "lente-basic",
    title: "Basic",
    subtitle: "Resina comum, a opção mais em conta",
    bullets: ["Boa para grau leve, até 2,00", "Em grau mais alto a lente fica grossa e pesada", "Tratamento escolhido à parte"],
    priceCents: 14999,
    days: [5, 7],
  },
  {
    id: "lente-plus",
    title: "Plus · fina",
    subtitle: "Mais fina e leve que a Basic",
    bullets: ["Indicada para grau de 2,00 a 4,00", "Fica bem mais discreta na armação", "Tratamento escolhido à parte"],
    priceCents: 34900,
    days: [5, 7],
    badge: "Mais escolhida",
  },
  {
    id: "lente-premium",
    title: "Premium · superfina",
    subtitle: "A mais fina de todas, para qualquer grau",
    bullets: ["Ideal para grau acima de 4,00", "Lente leve e bonita mesmo em grau alto", "Tratamento incluso, sem custo"],
    priceCents: 59900,
    days: [5, 7],
    badge: "Tratamento grátis",
    includesTreatment: true,
  },
  {
    id: "multifocal",
    title: "Multifocal",
    subtitle: "Longe, meia distância e perto na mesma lente",
    bullets: ["Para vista cansada (receita com adição)", "Comum a partir dos 40 anos", "Tratamento incluso, sem custo"],
    priceCents: 69990,
    days: [6, 8],
    includesTreatment: true,
  },
];

/*
 * Nas lentes com tratamento incluso, o antirreflexo e o filtro de luz azul
 * saem de graça; o fotossensível paga só a diferença para o filtro de luz azul.
 */
const INCLUDED_TREATMENT = "luz-azul";

/** Preço do tratamento para a lente escolhida (zero quando já vem incluso). */
export function treatmentPrice(lensId: string | undefined, treatment: Option): number {
  if (!findOption(lensId)?.includesTreatment) return treatment.priceCents;
  const included = findOption(INCLUDED_TREATMENT)?.priceCents ?? 0;
  return Math.max(0, treatment.priceCents - included);
}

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
    days: [5, 7],
  },
  {
    id: "luz-azul",
    title: "Filtro de luz azul + antirreflexo",
    subtitle: "Para quem passa o dia em telas",
    bullets: ["Filtra parte da luz azul-violeta", "Mais conforto no computador e celular"],
    priceCents: 9790,
    days: [5, 7],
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

/**
 * Lente sem tratamento, para o preço "a partir de" existir de verdade no
 * carrinho. Fica por último e só aparece nas lentes que cobram o tratamento.
 */
export const noTreatment: Option = {
  id: "sem-tratamento",
  title: "Sem tratamento",
  subtitle: "Só a lente com o seu grau",
  bullets: ["A lente reflete mais a luz"],
  priceCents: 0,
  days: [5, 7],
};

/** Tratamentos que o cliente pode escolher para a lente. */
export function treatmentOptions(lensId?: string): Option[] {
  return findOption(lensId)?.includesTreatment ? treatments : [...treatments, noTreatment];
}

/** Lentes sem grau (preço completo da lente). */
export const plainLenses: Option[] = [
  {
    id: "plano-luz-azul",
    title: "Filtro de luz azul",
    subtitle: "Proteção para telas, antirreflexo incluso",
    bullets: ["Ideal para o dia a dia no computador"],
    priceCents: 11290,
    days: [5, 7],
    badge: "Mais escolhido",
  },
  {
    id: "plano-antirreflexo",
    title: "Antirreflexo",
    subtitle: "Lente neutra, sem reflexos",
    bullets: ["Visual natural"],
    priceCents: 9090,
    days: [5, 7],
  },
];

/** Lente de leitura (pronta, só o grau positivo). */
export const readingLens: Option = {
  id: "leitura",
  title: "Lente de leitura",
  subtitle: "Mesmo grau nos dois olhos",
  bullets: ["Proteção UV e antirrisco"],
  priceCents: 9990,
  days: [5, 7],
};

export const readingPowers = ["+0,75", "+1,00", "+1,25", "+1,50", "+1,75", "+2,00", "+2,25", "+2,50", "+2,75", "+3,00", "+3,25", "+3,50"];

export type PrescriptionMethod = "digitar" | "whatsapp" | "loja";

export const prescriptionMethods: { id: PrescriptionMethod; title: string; subtitle: string; summary: string }[] = [
  { id: "digitar", title: "Digitar os dados da receita", subtitle: "Preencha os graus como estão no papel", summary: "digitada no site" },
  { id: "whatsapp", title: "Enviar uma foto da receita", subtitle: "Anexe ao finalizar a compra ou envie depois pelo WhatsApp", summary: "foto, no checkout ou pelo WhatsApp" },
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

const all = [...prescriptionLenses, ...multifocalFields, ...treatments, noTreatment, ...plainLenses, readingLens];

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
      if (t) {
        const price = treatmentPrice(lens?.id, t);
        const included = lens?.includesTreatment && price < t.priceCents;
        lines.push({ label: included && !price ? `${t.title} (incluso)` : t.title, priceCents: price });
      }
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
