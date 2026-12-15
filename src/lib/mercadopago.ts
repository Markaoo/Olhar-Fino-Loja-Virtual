import type { PaymentStatus } from "./checkout";

/*
 * Integração com o Mercado Pago. SÓ PARA O SERVIDOR: usa o token secreto.
 *
 * Variáveis de ambiente (configurar na Vercel, nunca no código):
 *   MP_ACCESS_TOKEN  token de acesso. Use o token de TESTE enquanto a loja não for ao ar.
 *   SITE_URL         endereço público do site (ex.: https://olharfino.vercel.app), para os retornos.
 *
 * Sem MP_ACCESS_TOKEN o checkout roda em "modo demonstração" e não cobra nada.
 *
 * Pix: API de Orders (POST /v1/orders), recomendada pelo Mercado Pago para integrações novas.
 *      O QR Code aparece no próprio site. Em teste, pagador com primeiro nome "APRO" é aprovado sozinho.
 * Cartão: Checkout Pro (POST /checkout/preferences). O cliente digita o cartão no ambiente do
 *      Mercado Pago, então o site nunca vê número de cartão.
 */

const API = "https://api.mercadopago.com";

export function mercadoPagoConfigured(): boolean {
  return Boolean(process.env.MP_ACCESS_TOKEN);
}

async function mp<T>(path: string, init: RequestInit & { idempotencyKey?: string } = {}): Promise<T> {
  const token = process.env.MP_ACCESS_TOKEN;
  if (!token) throw new Error("MP_ACCESS_TOKEN ausente");
  const headers: Record<string, string> = {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
    Accept: "application/json",
  };
  if (init.idempotencyKey) headers["X-Idempotency-Key"] = init.idempotencyKey;
  const res = await fetch(`${API}${path}`, { ...init, headers, cache: "no-store" });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    // Não registra o corpo inteiro: pode ter dados do cliente. Só a mensagem e os códigos de erro.
    const b = body as { message?: string; errors?: { code?: string; message?: string; details?: unknown[] }[] };
    const codes = (b.errors ?? [])
      .map((e) => [e.code, ...(Array.isArray(e.details) ? e.details.filter((d) => typeof d === "string") : [])].filter(Boolean).join(" "))
      .join("; ");
    const message = [b.message, codes].filter(Boolean).join(" | ") || res.statusText;
    throw new Error(`Mercado Pago ${res.status}: ${message}`);
  }
  return body as T;
}

const money = (cents: number) => (cents / 100).toFixed(2);

/* ---------- Pix (Orders API) ---------- */

interface OrderPayment {
  id?: string;
  status?: string;
  status_detail?: string;
  payment_method?: { id?: string; type?: string; qr_code?: string; qr_code_base64?: string; ticket_url?: string };
}

interface OrderResponse {
  id: string;
  status?: string;
  status_detail?: string;
  external_reference?: string;
  total_amount?: string;
  transactions?: { payments?: OrderPayment[] };
}

export async function createPixOrder(input: { ref: string; totalCents: number; email: string; firstName: string }) {
  const order = await mp<OrderResponse>("/v1/orders", {
    method: "POST",
    idempotencyKey: input.ref,
    body: JSON.stringify({
      type: "online",
      processing_mode: "automatic",
      external_reference: input.ref,
      total_amount: money(input.totalCents),
      payer: { email: input.email, first_name: input.firstName },
      transactions: {
        payments: [{ expiration_time: "PT30M", amount: money(input.totalCents), payment_method: { id: "pix", type: "bank_transfer" } }],
      },
    }),
  });
  const pm = order.transactions?.payments?.[0]?.payment_method;
  return {
    orderId: order.id,
    qrCode: pm?.qr_code || null,
    qrCodeBase64: pm?.qr_code_base64 || null,
    ticketUrl: pm?.ticket_url || null,
  };
}

/** Traduz o estado do pedido no Mercado Pago para o estado que o site mostra. */
function orderStatus(order: OrderResponse): PaymentStatus {
  const payment = order.transactions?.payments?.[0];
  const values = [order.status, order.status_detail, payment?.status, payment?.status_detail].map((v) => (v ?? "").toLowerCase());
  if (values.some((v) => v === "processed" || v === "accredited" || v === "approved")) return "aprovado";
  if (values.some((v) => v === "expired")) return "expirado";
  if (values.some((v) => ["canceled", "cancelled", "failed", "rejected", "refunded"].includes(v))) return "recusado";
  return "pendente";
}

const cents = (value?: string | number) => (value === undefined || value === null || value === "" ? undefined : Math.round(Number(value) * 100));

export type ProviderResult = { status: PaymentStatus; ref?: string; amountCents?: number };

export async function getPixOrder(orderId: string): Promise<ProviderResult> {
  const order = await mp<OrderResponse>(`/v1/orders/${encodeURIComponent(orderId)}`);
  return { status: orderStatus(order), ref: order.external_reference, amountCents: cents(order.total_amount) };
}

/* ---------- Cartão (Checkout Pro) ---------- */

interface PreferenceResponse {
  id: string;
  init_point?: string;
  sandbox_init_point?: string;
}

export async function createCardPreference(input: {
  ref: string;
  baseUrl: string;
  items: { id: string; title: string; unitCents: number }[];
  payer: { name: string; surname: string; email: string };
}) {
  const back = `${input.baseUrl}/pedido/${encodeURIComponent(input.ref)}?metodo=cartao`;
  const https = input.baseUrl.startsWith("https://");
  const pref = await mp<PreferenceResponse>("/checkout/preferences", {
    method: "POST",
    idempotencyKey: `${input.ref}-pref`,
    body: JSON.stringify({
      items: input.items.map((i) => ({ id: i.id, title: i.title.slice(0, 250), quantity: 1, unit_price: Number(money(i.unitCents)), currency_id: "BRL" })),
      payer: input.payer,
      external_reference: input.ref,
      expires: true,
      expiration_date_from: new Date().toISOString(),
      expiration_date_to: new Date(Date.now() + 30 * 60_000).toISOString(),
      back_urls: { success: back, pending: back, failure: back },
      // O retorno automático só é aceito com endereço https.
      ...(https ? { auto_return: "approved", notification_url: `${input.baseUrl}/api/webhooks/mercadopago` } : {}),
      statement_descriptor: "OLHARFINO",
      payment_methods: { excluded_payment_types: [{ id: "ticket" }, { id: "bank_transfer" }], installments: 12 },
    }),
  });
  const url = pref.init_point ?? pref.sandbox_init_point;
  if (!url) throw new Error("Mercado Pago não devolveu o link de pagamento");
  return { redirectUrl: url };
}

interface PaymentResponse {
  id: number;
  status?: string;
  external_reference?: string;
  transaction_amount?: number;
}

export async function getCardPayment(paymentId: string): Promise<ProviderResult> {
  const p = await mp<PaymentResponse>(`/v1/payments/${encodeURIComponent(paymentId)}`);
  const s = (p.status ?? "").toLowerCase();
  const status: PaymentStatus =
    s === "approved" ? "aprovado" : ["rejected", "cancelled", "refunded", "charged_back"].includes(s) ? "recusado" : "pendente";
  return { status, ref: p.external_reference, amountCents: cents(p.transaction_amount) };
}
