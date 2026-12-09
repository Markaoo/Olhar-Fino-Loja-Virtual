// Importar apenas no servidor. A credencial permite consultar o frete da loja.
function positive(value: string | undefined) {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : undefined;
}

export function shippingConfig() {
  const token = process.env.MELHOR_ENVIO_TOKEN?.trim();
  const email = process.env.MELHOR_ENVIO_EMAIL?.trim();
  const origin = process.env.MELHOR_ENVIO_CEP_ORIGEM?.replace("-", "");
  const environment = process.env.MELHOR_ENVIO_AMBIENTE;
  const services = process.env.MELHOR_ENVIO_SERVICOS?.trim();
  // Estimativa de um par embalado para simulação. As medidas informadas pela loja têm prioridade.
  const sample = environment === "sandbox" ? { length: "21", width: "17", height: "8", weight: "0.30" } : undefined;
  const length = positive(process.env.MELHOR_ENVIO_COMPRIMENTO_CM ?? sample?.length);
  const width = positive(process.env.MELHOR_ENVIO_LARGURA_CM ?? sample?.width);
  const height = positive(process.env.MELHOR_ENVIO_ALTURA_CM ?? sample?.height);
  const weight = positive(process.env.MELHOR_ENVIO_PESO_KG ?? sample?.weight);
  if (!token || !email || !/^\S+@\S+\.\S+$/.test(email) || !origin || !/^\d{8}$/.test(origin)) return null;
  if (!length || !width || !height || !weight) return null;
  if (environment !== "sandbox" && environment !== "production") return null;
  if (services && !/^\d+(,\d+)*$/.test(services)) return null;
  if (environment === "sandbox" && process.env.VERCEL_ENV === "production") return null;
  return {
    token, email, origin, environment, services, parcel: { length, width, height, weight },
    url: environment === "production" ? "https://melhorenvio.com.br" : "https://sandbox.melhorenvio.com.br",
  };
}

function numeric(value: unknown) {
  if (typeof value !== "number" && (typeof value !== "string" || !value.trim())) return NaN;
  return Number(value);
}

export function rankShipping(response: unknown) {
  // Com um único serviço em MELHOR_ENVIO_SERVICOS a API devolve o objeto do serviço, sem lista.
  type Row = {
    error?: unknown; id?: unknown; name?: unknown; company?: { name?: unknown };
    price?: unknown; custom_price?: unknown; delivery_time?: unknown; custom_delivery_time?: unknown;
  } | null;
  const rows: Row[] | null = Array.isArray(response) ? response
    : response && typeof response === "object" && "id" in response ? [response as Row] : null;
  if (!rows) throw new Error("Resposta inesperada na cotação");
  const options = rows.flatMap(row => {
    if (!row || row.error || !row.id || typeof row.name !== "string" || typeof row.company?.name !== "string") return [];
    const priceCents = Math.round(numeric(row.custom_price ?? row.price) * 100);
    const days = numeric(row.custom_delivery_time ?? row.delivery_time);
    if (!Number.isSafeInteger(priceCents) || priceCents < 0 || !Number.isSafeInteger(days) || days < 0) return [];
    return [{ id: String(row.id), carrier: row.company.name as string, service: row.name as string, priceCents, days }];
  });
  if (!options.length) return null;
  options.sort((a, b) => a.priceCents - b.priceCents || a.days - b.days);
  const cheapest = options[0];
  const fastest = options.reduce((best, option) => option.days < best.days ? option : best, cheapest);
  return { cheapest, fastest };
}

export async function quoteShipping(config: NonNullable<ReturnType<typeof shippingConfig>>, cep: string, values: number[]) {
  const response = await fetch(config.url + "/api/v2/me/shipment/calculate", {
    method: "POST",
    headers: {
      "Content-Type": "application/json", Accept: "application/json",
      Authorization: "Bearer " + config.token, "User-Agent": "Olhar Fino (" + config.email + ")",
    },
    body: JSON.stringify({
      from: { postal_code: config.origin }, to: { postal_code: cep },
      volumes: values.map(cents => ({ ...config.parcel, insurance: cents / 100 })),
      services: config.services,
    }),
    signal: AbortSignal.timeout(8000), cache: "no-store",
  });
  if (!response.ok) throw new Error("Falha ao consultar fretes");
  return rankShipping(await response.json());
}
