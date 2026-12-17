/*
 * Leitura do funil para o painel da equipe (sem dependência de navegador: testável).
 * Cada etapa conta sessões (visitas) diferentes no período.
 */

export const STEPS = [
  { key: "page_view", label: "Visitaram o site" },
  { key: "view_product", label: "Abriram um produto" },
  { key: "add_to_cart", label: "Colocaram no carrinho" },
  { key: "begin_checkout", label: "Começaram o checkout" },
  { key: "lead", label: "Deixaram nome e WhatsApp" },
  { key: "submit_checkout", label: "Clicaram em pagar" },
  { key: "order_created", label: "Geraram o pedido" },
  { key: "purchase", label: "Pagamento confirmado no site" },
] as const;

/** O que costuma resolver a perda em cada passagem (para orientar a equipe). */
export const HINTS: Record<string, string> = {
  view_product:
    "Muita gente sai sem abrir produto: o anúncio pode estar prometendo algo que a página inicial não mostra. Leve o clique direto para o catálogo ou para a armação do vídeo.",
  add_to_cart:
    "Veem a armação e não colocam no carrinho: preço, fotos ou dúvida de tamanho. Reforce o provador virtual e as medidas da armação.",
  begin_checkout:
    "Colocam no carrinho e não seguem: susto com o valor das lentes ou dúvida sobre a receita. Explique as lentes antes e ofereça ajuda no WhatsApp.",
  lead: "Abrem o checkout e não preenchem: formulário longo ou falta de confiança. Mostre selos de pagamento seguro e o frete grátis logo no começo.",
  submit_checkout:
    "Deixam o WhatsApp e não pagam: são os melhores leads. Chame no mesmo dia, de preferência na primeira hora.",
  order_created: "Clicam em pagar e o pedido não sai: pode ser erro no formulário ou no Mercado Pago. Confira os pedidos recusados.",
  purchase: "Pedido gerado e não pago: Pix que venceu ou cartão recusado. Chame para mandar um Pix novo.",
};

export interface StepRow {
  key: string;
  label: string;
  count: number;
  /** % de quem passou da etapa anterior. */
  fromPrev: number | null;
  /** % do total de visitas. */
  fromTop: number | null;
}

export function funnelRows(funnel: Record<string, number>): StepRow[] {
  const top = funnel.page_view ?? 0;
  return STEPS.map((s, i) => {
    const count = funnel[s.key] ?? 0;
    const prev = i === 0 ? null : funnel[STEPS[i - 1].key] ?? 0;
    return {
      key: s.key,
      label: s.label,
      count,
      fromPrev: prev === null ? null : prev > 0 ? Math.round((count / prev) * 1000) / 10 : null,
      fromTop: top > 0 ? Math.round((count / top) * 1000) / 10 : null,
    };
  });
}

/** A passagem onde mais gente desiste (precisa de pelo menos 5 pessoas na etapa anterior). */
export function biggestDrop(rows: StepRow[]): StepRow | null {
  let worst: StepRow | null = null;
  rows.forEach((row, i) => {
    if (i === 0 || row.fromPrev === null || rows[i - 1].count < 5) return;
    if (!worst || row.fromPrev < (worst.fromPrev ?? 100)) worst = row;
  });
  return worst;
}

/** Mensagem pronta para a equipe mandar no WhatsApp para quem não terminou a compra. */
export function leadMessage(name: string, items: { name: string }[]): string {
  const first = name.trim().split(/\s+/)[0] ?? "";
  const frame = items[0]?.name ? `a armação ${items[0].name}` : "um pedido";
  return `Olá, ${first}! Aqui é da Óticas Olhar Fino. Vi que você começou a comprar ${frame} no nosso site e não chegou a finalizar. Ficou alguma dúvida que eu possa ajudar? Se preferir, fechamos por aqui mesmo.`;
}
