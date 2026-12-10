import { quoteShipping, shippingConfig } from "@/lib/melhor-envio";
import { allow } from "@/lib/rate-limit";

const staffOrigin = process.env.FRETE_ORIGEM_PAINEL || "https://olhar-fino-loja-fisica.vercel.app";

function headers(request: Request) {
  const result = new Headers({ "Cache-Control": "no-store", Vary: "Origin" });
  if (request.headers.get("Origin") === staffOrigin) {
    result.set("Access-Control-Allow-Origin", staffOrigin);
    result.set("Access-Control-Allow-Methods", "POST, OPTIONS");
    result.set("Access-Control-Allow-Headers", "Content-Type");
  }
  return result;
}

export function OPTIONS(request: Request) {
  return new Response(null, { status: 204, headers: headers(request) });
}

export async function POST(request: Request) {
  const send = (result: unknown, status = 200) => Response.json(result, { status, headers: headers(request) });
  // A cotação usa a conta da loja no Melhor Envio: 40 consultas a cada 10 minutos por conexão.
  if (!allow("frete", request, 40, 10 * 60_000)) return send({ error: "Muitas consultas seguidas. Tente de novo em alguns minutos." }, 429);
  const body = await request.json().catch(() => null);
  const cep = body?.cep;
  const values = body?.itemValuesCents;
  if (typeof cep !== "string" || !/^\d{8}$/.test(cep) || !Array.isArray(values) || !values.length ||
      values.length > 10 || !values.every(v => Number.isSafeInteger(v) && v > 0 && v <= 100000000)) {
    return send({ error: "Confira o CEP e os itens para cotar o frete." }, 400);
  }
  const config = shippingConfig();
  if (!config) return send({ error: "A cotação de frete ainda não está configurada." }, 503);
  try {
    const quote = await quoteShipping(config, cep, values);
    if (!quote) return send({ error: "Nenhum serviço disponível para este CEP e pacote." }, 422);
    return send({ ...quote, sandbox: config.environment === "sandbox" });
  } catch {
    return send({ error: "Cotação indisponível agora. Tente novamente." }, 502);
  }
}
