import { createHash } from "node:crypto";
import { clientIp } from "./rate-limit";

/*
 * API de Conversões da Meta (servidor). SÓ PARA O SERVIDOR.
 * Liga sozinha quando existirem, na Vercel:
 *   NEXT_PUBLIC_META_PIXEL_ID  id do pixel (o mesmo do navegador)
 *   META_CAPI_TOKEN            token gerado no Gerenciador de Eventos (nunca no código)
 * Telefone, e-mail e nome vão só como hash SHA-256, como a Meta exige.
 * Desde 19/12/2026 (decisão do dono): vai para todo mundo, menos quem clicou em
 * "Recusar" no aviso de cookies (o navegador avisa). Ver /privacidade.
 */

const sha = (v: string) => createHash("sha256").update(v.trim().toLowerCase()).digest("hex");

export function capiConfigured() {
  return Boolean(process.env.NEXT_PUBLIC_META_PIXEL_ID && process.env.META_CAPI_TOKEN);
}

export interface ServerEvent {
  name: string;
  eventId: string;
  phone?: string;
  email?: string;
  firstName?: string;
  fbp?: string;
  fbc?: string;
  valueCents?: number;
  sourceUrl?: string;
  /** Produto (slug), para o ViewContent / AddToCart. */
  product?: string;
  numItems?: number;
}

export async function sendServerEvent(request: Request, input: ServerEvent) {
  if (!capiConfigured()) return;
  const user_data: Record<string, unknown> = {
    client_ip_address: clientIp(request),
    client_user_agent: request.headers.get("user-agent") ?? undefined,
    country: [sha("br")],
  };
  if (input.phone) user_data.ph = [sha(`55${input.phone}`)];
  if (input.email) user_data.em = [sha(input.email)];
  if (input.firstName) user_data.fn = [sha(input.firstName)];
  if (input.fbp && /^fb\.\d\.\d+\.\d+$/.test(input.fbp)) user_data.fbp = input.fbp;
  if (input.fbc && /^fb\.\d\.\d+\.[\w-]+$/.test(input.fbc)) user_data.fbc = input.fbc;
  const custom_data: Record<string, unknown> = {};
  if (input.valueCents !== undefined) Object.assign(custom_data, { value: input.valueCents / 100, currency: "BRL" });
  if (input.product) Object.assign(custom_data, { content_ids: [input.product], content_type: "product" });
  if (input.numItems) custom_data.num_items = input.numItems;
  const body = {
    data: [
      {
        event_name: input.name,
        event_time: Math.floor(Date.now() / 1000),
        event_id: input.eventId,
        action_source: "website",
        event_source_url: input.sourceUrl,
        user_data,
        ...(Object.keys(custom_data).length ? { custom_data } : {}),
      },
    ],
  };
  const url = `https://graph.facebook.com/v21.0/${process.env.NEXT_PUBLIC_META_PIXEL_ID}/events?access_token=${encodeURIComponent(process.env.META_CAPI_TOKEN ?? "")}`;
  await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(4000) }).catch(() => {});
}
