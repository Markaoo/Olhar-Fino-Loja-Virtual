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

export type ShippingOption = { id: string; carrier: string; service: string; priceCents: number; days: number };

export function rankShipping(response: unknown) {
  const options = shippingOptions(response);
  if (!options.length) return null;
  const cheapest = options[0];
  const fastest = options.reduce((best, option) => option.days < best.days ? option : best, cheapest);
  return { cheapest, fastest };
}

/** Todas as modalidades válidas da cotação, da mais barata para a mais cara. */
export function shippingOptions(response: unknown): ShippingOption[] {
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
  options.sort((a, b) => a.priceCents - b.priceCents || a.days - b.days);
  return options;
}

export async function quoteShipping(config: NonNullable<ReturnType<typeof shippingConfig>>, cep: string, values: number[]) {
  return rankShipping(await calculate(config, cep, values));
}

/** Cotação de um pacote só (todas as peças do pedido juntas), usada na etiqueta. */
export async function quoteLabel(config: NonNullable<ReturnType<typeof shippingConfig>>, cep: string, valueCents: number, pieces: number) {
  const volume = labelVolume(config, valueCents, pieces);
  const response = await fetch(config.url + "/api/v2/me/shipment/calculate", {
    method: "POST",
    headers: meHeaders(config),
    // Cota todas as modalidades da conta: a preferida (MELHOR_ENVIO_SERVICOS, hoje Loggi Coleta)
    // vem primeiro, e as outras ficam de reserva caso ela recuse o envio.
    body: JSON.stringify({ from: { postal_code: config.origin }, to: { postal_code: cep }, volumes: [volume] }),
    signal: AbortSignal.timeout(8000), cache: "no-store",
  });
  if (!response.ok) throw new Error(await meError(response, "Falha ao cotar a etiqueta"));
  const preferred = new Set((config.services ?? "").split(",").filter(Boolean));
  return shippingOptions(await response.json()).sort((a, b) => Number(preferred.has(b.id)) - Number(preferred.has(a.id)));
}

/** Um pacote por pedido: as peças vão empilhadas na mesma caixa. */
export function labelVolume(config: NonNullable<ReturnType<typeof shippingConfig>>, valueCents: number, pieces: number) {
  const n = Math.max(1, Math.min(pieces, 5));
  return {
    length: Math.ceil(config.parcel.length), width: Math.ceil(config.parcel.width),
    height: Math.ceil(config.parcel.height * n), weight: Math.round(config.parcel.weight * n * 100) / 100,
    insurance: valueCents / 100,
  };
}

export function meHeaders(config: NonNullable<ReturnType<typeof shippingConfig>>) {
  return {
    "Content-Type": "application/json", Accept: "application/json",
    Authorization: "Bearer " + config.token, "User-Agent": "Olhar Fino (" + config.email + ")",
  };
}

/** Mensagem de erro do Melhor Envio, curta e sem dados do token. */
export async function meError(response: Response, fallback: string) {
  const body = await response.json().catch(() => null) as { message?: unknown; error?: unknown; errors?: unknown } | null;
  const parts: string[] = [];
  if (typeof body?.error === "string") parts.push(body.error);
  if (typeof body?.message === "string") parts.push(body.message);
  if (body?.errors && typeof body.errors === "object") {
    for (const value of Object.values(body.errors as Record<string, unknown>)) {
      if (Array.isArray(value)) parts.push(...value.filter((v): v is string => typeof v === "string"));
      else if (typeof value === "string") parts.push(value);
    }
  }
  if (response.status === 401 || /unauthenticated/i.test(parts.join(" "))) return "O token do Melhor Envio não tem permissão para isso (veja docs/MELHOR_ENVIO.md).";
  const text = [...new Set(parts)].join(" ").slice(0, 400);
  return text ? `${fallback}: ${text}` : `${fallback} (erro ${response.status}).`;
}

async function calculate(config: NonNullable<ReturnType<typeof shippingConfig>>, cep: string, values: number[]) {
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
  return response.json() as Promise<unknown>;
}
