import { createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { allow } from "@/lib/rate-limit";
import { getCardPayment, getPixOrder, mercadoPagoConfigured } from "@/lib/mercadopago";
import { recordPayment } from "@/lib/orders-db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/*
 * Avisos do Mercado Pago (webhook). Configurar no painel do Mercado Pago:
 *   Suas integrações > Webhooks > URL: https://<site>/api/webhooks/mercadopago
 *   Eventos: "Pagamentos" e "Order (Mercado Pago)".
 *
 * O conteúdo do aviso nunca é usado como verdade: só o id. A situação real é
 * sempre consultada na API com o nosso token, então um aviso falso não aprova nada.
 *
 * Com SUPABASE_URL e SUPABASE_SECRET_KEY configurados, a situação vai para o pedido
 * no schema `store`, que aparece em "Pedidos online" no sistema interno.
 */
/*
 * Assinatura do aviso (opcional, recomendada): com MP_WEBHOOK_SECRET configurado
 * (painel do Mercado Pago > Webhooks > Assinatura secreta), aviso sem assinatura
 * válida é recusado. Manifesto oficial: "id:<data.id>;request-id:<x-request-id>;ts:<ts>;".
 */
function validSignature(request: Request, dataId: string): boolean {
  const secret = process.env.MP_WEBHOOK_SECRET?.trim();
  if (!secret) return true;
  const header = request.headers.get("x-signature") ?? "";
  const parts = Object.fromEntries(
    header.split(",").map((piece) => {
      const [k, ...v] = piece.split("=");
      return [k?.trim(), v.join("=").trim()];
    }),
  );
  const ts = parts.ts;
  const v1 = parts.v1;
  if (!ts || !v1 || !/^[0-9a-f]{64}$/i.test(v1)) return false;
  const requestId = request.headers.get("x-request-id");
  const id = /^[a-z0-9]+$/i.test(dataId) ? dataId.toLowerCase() : dataId;
  let manifest = "";
  if (id) manifest += `id:${id};`;
  if (requestId) manifest += `request-id:${requestId};`;
  manifest += `ts:${ts};`;
  const expected = createHmac("sha256", secret).update(manifest).digest();
  const received = Buffer.from(v1, "hex");
  return received.length === expected.length && timingSafeEqual(received, expected);
}

export async function POST(request: Request) {
  if (!mercadoPagoConfigured()) return NextResponse.json({ ok: true });
  if (!allow("webhook", request, 300, 60_000)) return NextResponse.json({ ok: false }, { status: 429 });

  const url = new URL(request.url);
  const body = (await request.json().catch(() => ({}))) as { type?: string; topic?: string; data?: { id?: string | number } };
  const type = (body.type ?? body.topic ?? url.searchParams.get("type") ?? url.searchParams.get("topic") ?? "").toLowerCase();
  const id = String(body.data?.id ?? url.searchParams.get("data.id") ?? url.searchParams.get("id") ?? "");

  if (!/^[A-Za-z0-9]{4,64}$/.test(id)) return NextResponse.json({ ok: true });
  if (!validSignature(request, url.searchParams.get("data.id") ?? id)) {
    console.warn("[webhook] assinatura inválida", type, id);
    return NextResponse.json({ ok: false }, { status: 401 });
  }

  try {
    if (type.startsWith("order")) {
      const order = await getPixOrder(id);
      console.info("[webhook] order", id, order.ref, order.status);
      if (order.ref && order.status !== "pendente") {
        await recordPayment({ ref: order.ref, resourceType: "order", resourceId: id, status: order.status, amountCents: order.amountCents });
      }
    } else if (type.startsWith("payment") && /^\d+$/.test(id)) {
      const payment = await getCardPayment(id);
      console.info("[webhook] payment", id, payment.ref, payment.status);
      if (payment.ref && payment.status !== "pendente") {
        await recordPayment({ ref: payment.ref, resourceType: "payment", resourceId: id, status: payment.status, amountCents: payment.amountCents });
      }
    }
  } catch (error) {
    // Solicita reentrega se a consulta ou gravação falhou.
    console.error("[webhook]", type, id, error instanceof Error ? error.message : error);
    return NextResponse.json({ ok: false }, { status: 503 });
  }
  return NextResponse.json({ ok: true });
}
