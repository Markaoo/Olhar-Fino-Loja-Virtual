import { NextResponse } from "next/server";
import { getCardPayment, getPixOrder, mercadoPagoConfigured, type ProviderResult } from "@/lib/mercadopago";
import { recordPayment } from "@/lib/orders-db";
import { allow } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/*
 * Situação de um pagamento, sempre consultada no Mercado Pago (fonte da verdade).
 *   GET /api/pagamento?ref=OF...&pedido=ORD...     Pix
 *   GET /api/pagamento?ref=OF...&pagamento=123...  cartão (id que volta do Checkout Pro)
 * Só confirma se o pagamento é mesmo deste pedido (external_reference = ref).
 */
export async function GET(request: Request) {
  // A página do pedido consulta a cada 5 s (120 em 10 minutos); 300 cobre duas abas abertas.
  if (!allow("pagamento", request, 300, 10 * 60_000)) {
    return NextResponse.json({ error: "Muitas consultas seguidas." }, { status: 429 });
  }
  const params = new URL(request.url).searchParams;
  const ref = params.get("ref") ?? "";
  const orderId = params.get("pedido");
  const paymentId = params.get("pagamento");

  if (!/^OF\d{6}-[A-Z0-9]{5}$/.test(ref)) return NextResponse.json({ error: "Pedido inválido." }, { status: 400 });
  if (!mercadoPagoConfigured()) return NextResponse.json({ error: "Pagamento online desligado." }, { status: 503 });

  try {
    let result: ProviderResult;
    let resource: { type: "order" | "payment"; id: string };
    if (orderId && /^[A-Za-z0-9]{6,64}$/.test(orderId)) {
      result = await getPixOrder(orderId);
      resource = { type: "order", id: orderId };
    } else if (paymentId && /^\d{4,24}$/.test(paymentId)) {
      result = await getCardPayment(paymentId);
      resource = { type: "payment", id: paymentId };
    } else return NextResponse.json({ error: "Pagamento inválido." }, { status: 400 });

    if (result.ref !== ref) return NextResponse.json({ error: "Pagamento não pertence a este pedido." }, { status: 404 });
    if (result.status !== "pendente") {
      await recordPayment({ ref, resourceType: resource.type, resourceId: resource.id, status: result.status, amountCents: result.amountCents });
    }
    return NextResponse.json({ status: result.status }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("[pagamento]", ref, error instanceof Error ? error.message : error);
    return NextResponse.json({ error: "Não foi possível consultar agora." }, { status: 502 });
  }
}
