import { NextResponse } from "next/server";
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
export async function POST(request: Request) {
  if (!mercadoPagoConfigured()) return NextResponse.json({ ok: true });

  const url = new URL(request.url);
  const body = (await request.json().catch(() => ({}))) as { type?: string; topic?: string; data?: { id?: string | number } };
  const type = (body.type ?? body.topic ?? url.searchParams.get("type") ?? url.searchParams.get("topic") ?? "").toLowerCase();
  const id = String(body.data?.id ?? url.searchParams.get("data.id") ?? url.searchParams.get("id") ?? "");

  if (!/^[A-Za-z0-9]{4,64}$/.test(id)) return NextResponse.json({ ok: true });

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
    // Responde 200 mesmo assim para o Mercado Pago não reenviar sem parar; o erro fica no log.
    console.error("[webhook]", type, id, error instanceof Error ? error.message : error);
  }
  return NextResponse.json({ ok: true });
}
