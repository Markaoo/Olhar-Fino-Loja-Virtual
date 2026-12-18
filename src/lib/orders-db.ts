import type { CustomerForm, PaymentStatus } from "./checkout";
import { captureFrame } from "./frame-photo";
import type { ResolvedItem } from "./pricing";
import type { LeadPayload, TrackPayload } from "./tracking-rules";

/*
 * Gravação dos pedidos da loja no Supabase (o mesmo banco do sistema interno).
 * SÓ PARA O SERVIDOR: usa a chave secreta, que ignora as regras de acesso.
 *
 * Variáveis de ambiente (configurar na Vercel, nunca no código):
 *   SUPABASE_URL         ex.: https://<projeto>.supabase.co
 *   SUPABASE_SECRET_KEY  chave secreta (sb_secret_...) ou a antiga service_role
 *
 * As tabelas ficam no schema `store`, que não é exposto pela API. O site só chama
 * funções liberadas apenas para a chave secreta.
 * A receita digitada pelo cliente NUNCA é enviada (a função também a descarta).
 */

export function ordersDbConfigured(): boolean {
  return Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SECRET_KEY);
}

async function rpc<T>(fn: string, params: Record<string, unknown>): Promise<T> {
  const url = process.env.SUPABASE_URL?.replace(/\/$/, "");
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) throw new Error("Supabase não configurado");
  const headers: Record<string, string> = { apikey: key, "Content-Type": "application/json", Accept: "application/json" };
  // A chave antiga (JWT) também precisa ir no Authorization; a nova (sb_secret_) não.
  if (key.startsWith("eyJ")) headers.Authorization = `Bearer ${key}`;
  const res = await fetch(`${url}/rest/v1/rpc/${fn}`, { method: "POST", headers, body: JSON.stringify(params), cache: "no-store" });
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    const message = (body as { message?: string } | null)?.message ?? res.statusText;
    throw new Error(`Supabase ${res.status}: ${message}`);
  }
  return body as T;
}

export async function saveOnlineOrder(input: {
  ref: string;
  mode: "demo" | "live";
  payment: "pix" | "cartao";
  delivery: "retirada" | "entrega";
  customer: CustomerForm;
  items: ResolvedItem[];
  totalCents: number;
  photo?: string;
  /** Cupom usado, guardado no histórico do pedido para a equipe ver. */
  coupon?: { code: string; percent: number; discount_cents: number; subtotal_before_cents: number };
}) {
  const c = input.customer;
  const subtotal = input.items.reduce((sum, i) => sum + i.totalCents, 0);
  const snapshots: string[] = [];
  for (let i = 0; i < input.items.length; i += 2) {
    snapshots.push(...await Promise.all(input.items.slice(i, i + 2).map(item => captureFrame(item.variant))));
  }
  return rpc<{ id: string; ref: string; existing: boolean }>(input.photo ? "store_create_order_with_photo" : "store_create_online_order", {
    ...(input.photo ? { p_photo: input.photo } : {}),
    p: {
      ref: input.ref,
      ...(input.coupon ? { coupon: input.coupon } : {}),
      mode: input.mode,
      payment_method: input.payment,
      delivery: input.delivery,
      buyer_name: c.name.trim(),
      buyer_email: c.email.trim(),
      buyer_phone: c.phone.replace(/\D/g, ""),
      address:
        input.delivery === "entrega"
          ? { cpf: c.cpf.replace(/\D/g, ""), cep: c.cep, rua: c.street, numero: c.number, complemento: c.complement, bairro: c.district, cidade: c.city, uf: c.state }
          : null,
      needs_prescription: input.items.some((i) => i.config.use === "grau"),
      subtotal_cents: subtotal,
      total_cents: input.totalCents,
      items: input.items.map((i, index) => {
        const { prescription: _ignored, ...lensConfig } = i.config;
        void _ignored;
        return {
          product_slug: i.product.slug,
          variant_id: i.variant.id,
          frame_path: i.variant.framePath,
          frame_jpeg: snapshots[index],
          name: i.product.name,
          color: i.variant.colorName,
          lens_lines: i.lenses.map((l) => l.label),
          lens_config: lensConfig,
          unit_cents: i.totalCents,
          total_cents: i.totalCents,
        };
      }),
    },
  });
}

/** true se o comprador nunca teve pedido pago na loja online (e-mail, CPF ou celular). */
export function isFirstPurchase(email: string, cpf: string, phone: string) {
  return rpc<boolean>("store_coupon_first_purchase", { p_email: email, p_cpf: cpf, p_phone: phone });
}

export async function attachProviderOrder(ref: string, providerOrderId: string) {
  await rpc("store_attach_provider", { p_ref: ref, p_provider_order_id: providerOrderId });
}

/** Registra o que o Mercado Pago respondeu. Repetições são ignoradas no banco. */
export async function recordPayment(input: {
  ref: string;
  resourceType: "order" | "payment";
  resourceId: string;
  status: PaymentStatus;
  amountCents?: number;
}) {
  if (!ordersDbConfigured()) return;
  await rpc("store_record_payment", {
    p_ref: input.ref,
    p_resource_type: input.resourceType,
    p_resource_id: input.resourceId,
    p_status: input.status,
    p_amount_cents: input.amountCents ?? null,
  });
}

export function abortCheckout(ref: string) {
  return rpc("store_abort_checkout", { p_ref: ref });
}

/**
 * Confere o login da equipe (token do Supabase Auth enviado pelo sistema interno)
 * e devolve o id do usuário. O papel na loja é conferido depois, dentro das funções.
 */
export async function staffUserId(accessToken: string): Promise<string | null> {
  const url = process.env.SUPABASE_URL?.replace(/\/$/, "");
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key || !/^[\w-]+\.[\w-]+\.[\w-]+$/.test(accessToken)) return null;
  const res = await fetch(`${url}/auth/v1/user`, {
    headers: { apikey: key, Authorization: `Bearer ${accessToken}` }, cache: "no-store", signal: AbortSignal.timeout(8000),
  }).catch(() => null);
  if (!res?.ok) return null;
  const user = (await res.json().catch(() => null)) as { id?: unknown } | null;
  return typeof user?.id === "string" ? user.id : null;
}

export function labelOrder<T>(orderId: string, userId: string) {
  return rpc<T>("store_label_order", { p_order: orderId, p_user: userId });
}

export function labelSave(orderId: string, userId: string, shipping: Record<string, unknown>, kind: string, detail: Record<string, unknown> = {}) {
  return rpc("store_label_save", { p_order: orderId, p_user: userId, p_shipping: shipping, p_kind: kind, p_detail: detail });
}

export function requestFrame(variant: string, phone: string) {
  return rpc<boolean>("store_request_frame", { p_variant: variant, p_phone: phone });
}

/* Funil e leads (scripts/sql/funil-leads-2026-12-17.sql). */

export function trackEvent(p: TrackPayload) {
  return rpc("store_track", { p });
}

export function saveLead(p: LeadPayload | { id: string; optout: true }) {
  return rpc<boolean>("store_save_lead", { p });
}

export function leadConverted(id: string, ref: string) {
  return rpc("store_lead_converted", { p_lead: id, p_ref: ref });
}

export function staffPanel<T>(userId: string, days: number) {
  return rpc<T>("store_staff_panel", { p_user: userId, p_days: days });
}

export function leadStatus(userId: string, leadId: string, status: "aberto" | "contatado" | "descartado") {
  return rpc("store_lead_status", { p_user: userId, p_lead: leadId, p_status: status });
}
