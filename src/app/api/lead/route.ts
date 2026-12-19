import { parseLead } from "@/lib/tracking-rules";
import { allow } from "@/lib/rate-limit";
import { leadConverted, ordersDbConfigured, saveLead } from "@/lib/orders-db";
import { sendServerEvent } from "@/lib/meta-capi";

export const runtime = "nodejs";

/*
 * Lead do checkout: nome e celular de quem começou a compra, para a equipe chamar
 * no WhatsApp se a pessoa não terminar. Guardado por até 30 dias (ver /privacidade).
 * Aceita também: { id, optout: true } (a pessoa pediu para não ser chamada)
 * e { id, ref } (o pedido foi criado: o lead vira "convertido").
 */
export async function POST(request: Request) {
  if (!allow("lead", request, 40, 600000)) return Response.json({}, { status: 429 });
  if (!request.headers.get("content-type")?.startsWith("application/json") || Number(request.headers.get("content-length")) > 6000)
    return Response.json({}, { status: 400 });
  const raw = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const lead = parseLead(raw);
  if (!lead) return Response.json({}, { status: 400 });
  if (!ordersDbConfigured()) return Response.json({ ok: true, demo: true });
  try {
    if ("convert" in lead) {
      await leadConverted(lead.id, lead.ref);
      return Response.json({ ok: true });
    }
    await saveLead(lead);
    // Para a Meta, só quem não recusou os cookies, e um Lead por pessoa (o id do lead casa com o do navegador).
    if (!("optout" in lead) && (raw?.consent === true || raw?.meta === true) && raw.first === true) {
      await sendServerEvent(request, {
        name: "Lead",
        eventId: `lead-${lead.id}`,
        phone: lead.phone,
        email: lead.email,
        firstName: lead.name.split(" ")[0],
        fbp: typeof raw.fbp === "string" ? raw.fbp : undefined,
        fbc: typeof raw.fbc === "string" ? raw.fbc : undefined,
        valueCents: lead.total,
        sourceUrl: `${process.env.SITE_URL ?? ""}/checkout`,
      });
    }
    return Response.json({ ok: true });
  } catch {
    return Response.json({}, { status: 503 });
  }
}
