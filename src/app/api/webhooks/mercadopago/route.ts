import { NextResponse } from "next/server";
import { getCardPayment, getPixOrder, mercadoPagoConfigured } from "@/lib/mercadopago";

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
 * PENDENTE: gravar o pedido no schema `store` do Supabase e avisar o sistema
 * interno (docs/INTEGRACAO_PEDIDOS.md). Enquanto o banco não é aprovado, só registra no log.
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
    } else if (type.startsWith("payment") && /^\d+$/.test(id)) {
      const payment = await getCardPayment(id);
      console.info("[webhook] payment", id, payment.ref, payment.status);
    }
  } catch (error) {
    // Responde 200 mesmo assim para o Mercado Pago não reenviar sem parar; o erro fica no log.
    console.error("[webhook]", type, id, error instanceof Error ? error.message : error);
  }
  return NextResponse.json({ ok: true });
}
