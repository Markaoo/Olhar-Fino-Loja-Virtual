import { onlyDigits, validCpf } from "./checkout";
import { labelVolume, meError, meHeaders, shippingConfig } from "./melhor-envio";
import { store } from "./store";

/*
 * Etiqueta do Melhor Envio para um pedido online. SÓ PARA O SERVIDOR.
 * Quem chama é a equipe, pelo sistema interno (rota /api/etiqueta).
 * Fluxo da API: carrinho -> checkout (paga com o saldo da carteira) -> gerar -> imprimir.
 * Ver docs/MELHOR_ENVIO.md (token com permissão de compra e dados do remetente).
 */

type Config = NonNullable<ReturnType<typeof shippingConfig>>;

export { onlyDigits, validCpf };

/**
 * Remetente: dados públicos da loja (store.ts) e o documento numa variável de
 * ambiente (CPF do titular da conta enquanto a loja não tem CNPJ no site).
 */
export function senderConfig() {
  const cnpj = onlyDigits(store.cnpj);
  const document = onlyDigits(process.env.MELHOR_ENVIO_REMETENTE_DOCUMENTO ?? "");
  if (cnpj.length !== 14 && document.length !== 11 && document.length !== 14) return null;
  const isCompany = cnpj.length === 14 || document.length === 14;
  const origin = process.env.MELHOR_ENVIO_CEP_ORIGEM?.replace("-", "") ?? "";
  return {
    name: process.env.MELHOR_ENVIO_REMETENTE_NOME?.trim() || store.name,
    phone: onlyDigits(process.env.MELHOR_ENVIO_REMETENTE_TELEFONE ?? "") || store.whatsapp.replace(/^55/, ""),
    email: process.env.MELHOR_ENVIO_EMAIL?.trim() ?? "",
    document: isCompany ? "" : document,
    company_document: isCompany ? (cnpj.length === 14 ? cnpj : document) : "",
    state_register: "ISENTO",
    address: process.env.MELHOR_ENVIO_REMETENTE_RUA?.trim() || "Rua Barão de Jundiaí",
    number: process.env.MELHOR_ENVIO_REMETENTE_NUMERO?.trim() || "149",
    complement: process.env.MELHOR_ENVIO_REMETENTE_COMPLEMENTO?.trim() || "Loja 01",
    district: process.env.MELHOR_ENVIO_REMETENTE_BAIRRO?.trim() || store.address.district,
    city: process.env.MELHOR_ENVIO_REMETENTE_CIDADE?.trim() || store.address.city,
    state_abbr: process.env.MELHOR_ENVIO_REMETENTE_UF?.trim() || store.address.state,
    postal_code: origin,
    country_id: "BR",
  };
}

export type LabelOrder = {
  id: string;
  ref: string;
  mode: "demo" | "live";
  payment_status: string;
  delivery: string;
  name: string;
  email: string;
  phone: string;
  address: Record<string, string> | null;
  total_cents: number;
  shipping: Shipping;
  items: { name: string; color: string; total_cents: number }[];
};

export type Shipping = {
  cpf?: string;
  me_id?: string;
  protocol?: string;
  service_id?: string;
  service?: string;
  price_cents?: number;
  status?: "carrinho" | "paga" | "gerada";
  tracking?: string;
  print_url?: string;
  environment?: string;
  updated_at?: string;
};

async function me(config: Config, path: string, body: unknown, fallback: string) {
  const response = await fetch(config.url + path, {
    method: "POST", headers: meHeaders(config), body: JSON.stringify(body),
    signal: AbortSignal.timeout(15000), cache: "no-store",
  });
  if (!response.ok) throw new LabelError(await meError(response, fallback), response.status);
  return response.json() as Promise<unknown>;
}

export class LabelError extends Error {
  constructor(message: string, public status = 0) {
    super(message);
  }
}

/** Coloca o envio no carrinho do Melhor Envio. Ainda não cobra nada. */
export async function addToCart(config: Config, order: LabelOrder, cpf: string, serviceId: string) {
  const sender = senderConfig();
  if (!sender) throw new LabelError("Falta o documento do remetente (MELHOR_ENVIO_REMETENTE_DOCUMENTO na Vercel).");
  const a = order.address ?? {};
  const { length, width, height, weight } = labelVolume(config, order.total_cents, order.items.length || 1);
  const body = {
    service: Number(serviceId),
    from: sender,
    to: {
      name: order.name, phone: onlyDigits(order.phone), email: order.email,
      document: onlyDigits(cpf), state_register: "ISENTO",
      address: a.rua ?? "", number: a.numero ?? "", complement: a.complemento ?? "",
      district: a.bairro ?? "", city: a.cidade ?? "", state_abbr: (a.uf ?? "").toUpperCase(),
      postal_code: onlyDigits(a.cep ?? ""), country_id: "BR",
    },
    // Declaração de conteúdo (sem nota fiscal): um produto por item do pedido.
    products: order.items.map((i) => ({
      name: `Óculos ${i.name} (${i.color})`.slice(0, 100),
      quantity: "1",
      unitary_value: (i.total_cents / 100).toFixed(2),
    })),
    volumes: [{ length, width, height, weight }],
    options: {
      insurance_value: order.total_cents / 100,
      receipt: false, own_hand: false, reverse: false, non_commercial: true,
      platform: store.name,
      tags: [{ tag: order.ref, url: null }],
      reminder: `Pedido ${order.ref}`,
    },
  };
  const result = await me(config, "/api/v2/me/cart", body, "O Melhor Envio recusou o envio") as { id?: unknown; protocol?: unknown; price?: unknown };
  if (typeof result?.id !== "string") throw new LabelError("Resposta inesperada do Melhor Envio ao criar o envio.");
  return {
    me_id: result.id,
    protocol: typeof result.protocol === "string" ? result.protocol : undefined,
    price_cents: Math.round(Number(result.price) * 100) || undefined,
  };
}

/** Paga a etiqueta com o saldo da carteira do Melhor Envio. Repetir não cobra de novo. */
export async function payLabel(config: Config, meId: string) {
  try {
    await me(config, "/api/v2/me/shipment/checkout", { orders: [meId] }, "Não deu para pagar a etiqueta");
  } catch (error) {
    // "Existe uma ou mais orders que já foram pagas": já estava paga, segue.
    if (error instanceof LabelError && /j[áa] foram pagas/i.test(error.message)) return;
    throw error;
  }
}

export async function generateLabel(config: Config, meId: string) {
  const result = await me(config, "/api/v2/me/shipment/generate", { orders: [meId] }, "Não deu para gerar a etiqueta") as Record<string, { status?: unknown; message?: unknown }>;
  const row = result?.[meId];
  if (row && row.status === false) throw new LabelError(`Não deu para gerar a etiqueta: ${String(row.message ?? "")}`.trim());
}

/** Link para imprimir. "public" abre sem login no Melhor Envio (só a equipe vê o link). */
export async function printUrl(config: Config, meId: string) {
  const result = await me(config, "/api/v2/me/shipment/print", { mode: "public", orders: [meId] }, "Não deu para abrir a etiqueta") as { url?: unknown };
  return typeof result?.url === "string" ? result.url : undefined;
}

export async function trackingCode(config: Config, meId: string) {
  const result = await me(config, "/api/v2/me/shipment/tracking", { orders: [meId] }, "Não deu para ler o rastreio") as Record<string, { tracking?: unknown; status?: unknown }>;
  const row = result?.[meId];
  return { tracking: typeof row?.tracking === "string" ? row.tracking : undefined, status: typeof row?.status === "string" ? row.status : undefined };
}
