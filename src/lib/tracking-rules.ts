/*
 * Regras do rastreio, sem dependência de navegador ou servidor (usadas pelos dois e pelos testes).
 * O funil é anônimo: sessão aleatória por aba, origem do anúncio (UTM) e tipo de aparelho.
 * Nada de nome, telefone, e-mail ou IP nos eventos.
 */

export const FUNNEL_EVENTS = [
  "page_view",
  "view_product",
  "tryon_start",
  "add_to_cart",
  "view_cart",
  "begin_checkout",
  "lead",
  "submit_checkout",
  "order_created",
  "purchase",
  "whatsapp_click",
  // Engajamento: value = segundos com a página aberta na tela / quanto da página a pessoa viu (0 a 100%).
  "page_time",
  "scroll",
] as const;
export type FunnelEvent = (typeof FUNNEL_EVENTS)[number];

/** Nome do evento padrão da Meta para cada etapa (as que não têm equivalente ficam como personalizadas). */
export const META_EVENT: Record<FunnelEvent, { name: string; custom?: boolean } | null> = {
  page_view: { name: "PageView" },
  view_product: { name: "ViewContent" },
  tryon_start: { name: "ProvadorVirtual", custom: true },
  add_to_cart: { name: "AddToCart" },
  view_cart: { name: "VerCarrinho", custom: true },
  begin_checkout: { name: "InitiateCheckout" },
  lead: { name: "Lead" },
  submit_checkout: { name: "AddPaymentInfo" },
  order_created: { name: "PedidoCriado", custom: true },
  purchase: { name: "Purchase" },
  whatsapp_click: { name: "Contact" },
  page_time: null,
  scroll: null,
};

export interface TrackPayload {
  session: string;
  event: FunnelEvent;
  path?: string;
  product?: string;
  value?: number;
  source?: string;
  medium?: string;
  campaign?: string;
  content?: string;
  device?: "celular" | "computador";
}

const clean = (v: unknown, max: number) =>
  typeof v === "string" && v.trim() ? v.trim().slice(0, max).replace(/[^\p{L}\p{N} ._\-/:]/gu, "") || undefined : undefined;

/** Confere e limpa um evento vindo do navegador. null = descartar. */
export function parseTrack(input: unknown): TrackPayload | null {
  if (!input || typeof input !== "object") return null;
  const o = input as Record<string, unknown>;
  if (typeof o.session !== "string" || !/^[a-z0-9]{8,40}$/.test(o.session)) return null;
  if (typeof o.event !== "string" || !(FUNNEL_EVENTS as readonly string[]).includes(o.event)) return null;
  const max = o.event === "scroll" ? 100 : o.event === "page_time" ? 3600 : 10_000_000;
  const value = typeof o.value === "number" && Number.isInteger(o.value) && o.value >= 0 && o.value <= max ? o.value : undefined;
  if ((o.event === "scroll" || o.event === "page_time") && value === undefined) return null;
  const path = typeof o.path === "string" && o.path.startsWith("/") ? o.path.split("?")[0].slice(0, 200) : undefined;
  return {
    session: o.session,
    event: o.event as FunnelEvent,
    path,
    product: typeof o.product === "string" && /^[a-z0-9-]{1,120}$/.test(o.product) ? o.product : undefined,
    value,
    source: clean(o.source, 60)?.toLowerCase(),
    medium: clean(o.medium, 60)?.toLowerCase(),
    campaign: clean(o.campaign, 120),
    content: clean(o.content, 120),
    device: o.device === "celular" || o.device === "computador" ? o.device : undefined,
  };
}

/**
 * Parte do evento que vai para a Meta pelo servidor (API de Conversões).
 * Só vem do navegador de quem não recusou no aviso de cookies.
 */
export interface MetaPayload {
  id: string;
  url?: string;
  fbp?: string;
  fbc?: string;
  numItems?: number;
}

/** Confere a parte "meta" do evento. null = não mandar para a Meta. */
export function parseMeta(input: unknown): MetaPayload | null {
  if (!input || typeof input !== "object") return null;
  const o = input as Record<string, unknown>;
  if (typeof o.id !== "string" || !/^[\w-]{6,80}$/.test(o.id)) return null;
  let url: string | undefined;
  try {
    if (typeof o.url === "string" && o.url.length <= 300) {
      const u = new URL(o.url);
      if (u.protocol === "https:" || u.hostname === "localhost") url = `${u.origin}${u.pathname}`;
    }
  } catch {
    /* sem url */
  }
  return {
    id: o.id,
    url,
    fbp: typeof o.fbp === "string" && /^fb\.\d\.\d+\.\d+$/.test(o.fbp) ? o.fbp : undefined,
    fbc: typeof o.fbc === "string" && o.fbc.length <= 400 && /^fb\.\d\.\d+\.[\w-]+$/.test(o.fbc) ? o.fbc : undefined,
    numItems: typeof o.numItems === "number" && Number.isInteger(o.numItems) && o.numItems > 0 && o.numItems < 100 ? o.numItems : undefined,
  };
}

/** Origem da visita: UTM do link; sem UTM, o site de onde veio; sem nada, direto. */
export function sourceFrom(search: string, referrer: string, ownHost: string) {
  const q = new URLSearchParams(search);
  const utm = { source: q.get("utm_source") ?? undefined, medium: q.get("utm_medium") ?? undefined, campaign: q.get("utm_campaign") ?? undefined, content: q.get("utm_content") ?? undefined };
  if (utm.source) return utm;
  if (q.get("fbclid")) return { source: "facebook", medium: "clique", campaign: undefined, content: undefined };
  if (q.get("gclid")) return { source: "google", medium: "anuncio", campaign: undefined, content: undefined };
  try {
    const host = referrer ? new URL(referrer).hostname.replace(/^www\./, "") : "";
    if (!host || host === ownHost.replace(/^www\./, "")) return null;
    const known: [RegExp, string][] = [[/(^|\.)(facebook|fb)\.com$/, "facebook"], [/(^|\.)instagram\.com$/, "instagram"], [/(^|\.)google\./, "google"], [/(^|\.)whatsapp\./, "whatsapp"], [/(^|\.)bing\.com$/, "bing"]];
    const name = known.find(([re]) => re.test(host))?.[1] ?? host;
    return { source: name, medium: "referencia", campaign: undefined, content: undefined };
  } catch {
    return null;
  }
}

/** Celular brasileiro: 11 dígitos, DDD válido e 9 na frente. Aceita +55. */
export function normalizePhone(raw: string): string | null {
  const digits = raw.replace(/\D/g, "").replace(/^55(?=\d{11}$)/, "");
  return /^[1-9][0-9]9\d{8}$/.test(digits) ? digits : null;
}

export interface LeadPayload {
  id: string;
  session?: string;
  name: string;
  phone: string;
  email?: string;
  cart: { name: string; color: string; totalCents: number }[];
  total: number;
  step: "dados" | "endereco" | "pagamento";
  source?: string;
  campaign?: string;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

/** Confere o lead do checkout. Precisa de nome e de um celular válido. */
export function parseLead(input: unknown): LeadPayload | { optout: true; id: string } | { convert: true; id: string; ref: string } | null {
  if (!input || typeof input !== "object") return null;
  const o = input as Record<string, unknown>;
  if (typeof o.id !== "string" || !UUID.test(o.id)) return null;
  if (o.optout === true) return { optout: true, id: o.id };
  if (typeof o.ref === "string") return /^[A-Z0-9-]{4,40}$/i.test(o.ref) ? { convert: true, id: o.id, ref: o.ref } : null;
  const name = typeof o.name === "string" ? o.name.trim().replace(/\s+/g, " ").slice(0, 120) : "";
  const phone = typeof o.phone === "string" ? normalizePhone(o.phone) : null;
  if (name.length < 2 || !phone) return null;
  const email = typeof o.email === "string" && /^[^\s@]{1,64}@[^\s@]{1,90}\.[^\s@]{2,}$/.test(o.email.trim()) ? o.email.trim().slice(0, 160) : undefined;
  const cart = Array.isArray(o.cart)
    ? o.cart.slice(0, 10).flatMap((i) => {
        const it = i as Record<string, unknown>;
        return typeof it?.name === "string" && typeof it.color === "string" && typeof it.totalCents === "number"
          ? [{ name: it.name.slice(0, 80), color: it.color.slice(0, 60), totalCents: Math.max(0, Math.round(it.totalCents)) }]
          : [];
      })
    : [];
  const total = typeof o.total === "number" && o.total >= 0 && o.total < 10_000_000 ? Math.round(o.total) : 0;
  const step = o.step === "endereco" || o.step === "pagamento" ? o.step : "dados";
  return {
    id: o.id,
    session: typeof o.session === "string" && /^[a-z0-9]{8,40}$/.test(o.session) ? o.session : undefined,
    name, phone, email, cart, total, step,
    source: clean(o.source, 60)?.toLowerCase(),
    campaign: clean(o.campaign, 120),
  };
}
