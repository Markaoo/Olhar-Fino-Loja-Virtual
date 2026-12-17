import { parseTrack } from "@/lib/tracking-rules";
import { allow } from "@/lib/rate-limit";
import { ordersDbConfigured, trackEvent } from "@/lib/orders-db";

/** Recebe uma etapa do funil (anônima) e grava no banco da loja. Nunca atrapalha o site: responde 204 sempre. */
export async function POST(request: Request) {
  const done = new Response(null, { status: 204 });
  if (!ordersDbConfigured() || !allow("funil", request, 240, 600000)) return done;
  if (Number(request.headers.get("content-length")) > 2048) return done;
  // Robôs e pré-carregamentos não contam.
  const ua = request.headers.get("user-agent") ?? "";
  if (!ua || /bot|crawler|spider|preview|facebookexternalhit|headless/i.test(ua)) return done;
  const payload = parseTrack(await request.json().catch(() => null));
  if (!payload) return done;
  await trackEvent(payload).catch(() => {});
  return done;
}
