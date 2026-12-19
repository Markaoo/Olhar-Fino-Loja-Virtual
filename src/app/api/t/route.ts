import { after } from "next/server";
import { META_EVENT, parseMeta, parseTrack } from "@/lib/tracking-rules";
import { allow } from "@/lib/rate-limit";
import { ordersDbConfigured, trackEvent } from "@/lib/orders-db";
import { capiConfigured, sendServerEvent } from "@/lib/meta-capi";

export const runtime = "nodejs";

/**
 * Recebe uma etapa do funil e grava no banco da loja (anônimo). Se o evento traz a parte
 * "meta" (só vem de quem não recusou os cookies), repassa também para a API de Conversões.
 * Nunca atrapalha o site: responde 204 sempre.
 */
export async function POST(request: Request) {
  const done = new Response(null, { status: 204 });
  if (!allow("funil", request, 240, 600000)) return done;
  if (Number(request.headers.get("content-length")) > 4096) return done;
  // Robôs e pré-carregamentos não contam.
  const ua = request.headers.get("user-agent") ?? "";
  if (!ua || /bot|crawler|spider|preview|facebookexternalhit|headless/i.test(ua)) return done;
  const raw = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const payload = parseTrack(raw);
  if (!payload) return done;
  if (ordersDbConfigured()) await trackEvent(payload).catch(() => {});

  const meta = META_EVENT[payload.event];
  const extra = parseMeta(raw?.meta);
  // O Lead vai pela rota /api/lead, que tem o contato do checkout.
  if (meta && extra && payload.event !== "lead" && capiConfigured()) {
    after(() =>
      sendServerEvent(request, {
        name: meta.name,
        eventId: extra.id,
        fbp: extra.fbp,
        fbc: extra.fbc,
        valueCents: payload.value,
        product: payload.product,
        numItems: extra.numItems,
        sourceUrl: extra.url,
      }),
    );
  }
  return done;
}
