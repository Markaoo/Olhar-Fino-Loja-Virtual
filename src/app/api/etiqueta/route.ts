import { quoteLabel, shippingConfig } from "@/lib/melhor-envio";
import { labelOrder, labelSave, ordersDbConfigured, staffUserId } from "@/lib/orders-db";
import { allow } from "@/lib/rate-limit";
import {
  LabelError,
  addToCart,
  generateLabel,
  onlyDigits,
  payLabel,
  printUrl,
  senderConfig,
  trackingCode,
  validCpf,
  type LabelOrder,
  type Shipping,
} from "@/lib/shipping-label";

/*
 * Etiqueta do Melhor Envio, chamada pelo sistema interno (Pedidos online → Detalhes).
 * Só a equipe (gestão e atendimento) usa: o painel manda o token de login do
 * Supabase e as funções do banco conferem o papel na loja.
 *
 * Ações:
 *   cotar     → lista as modalidades e preços para o pacote do pedido (não cobra)
 *   comprar   → carrinho + pagamento com o saldo da carteira + gerar + link de impressão
 *   atualizar → refaz o link de impressão e lê o código de rastreio
 */

const staffOrigin = process.env.FRETE_ORIGEM_PAINEL || "https://olhar-fino-loja-fisica.vercel.app";

function headers(request: Request) {
  const result = new Headers({ "Cache-Control": "no-store", Vary: "Origin" });
  if (request.headers.get("Origin") === staffOrigin) {
    result.set("Access-Control-Allow-Origin", staffOrigin);
    result.set("Access-Control-Allow-Methods", "POST, OPTIONS");
    result.set("Access-Control-Allow-Headers", "Content-Type, Authorization");
  }
  return result;
}

export function OPTIONS(request: Request) {
  return new Response(null, { status: 204, headers: headers(request) });
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(request: Request) {
  const send = (result: unknown, status = 200) => Response.json(result, { status, headers: headers(request) });
  if (!allow("etiqueta", request, 30, 10 * 60_000)) return send({ error: "Muitas tentativas seguidas. Espere alguns minutos." }, 429);
  if (!ordersDbConfigured()) return send({ error: "O banco de pedidos não está configurado no site." }, 503);

  const token = request.headers.get("Authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  const userId = token ? await staffUserId(token) : null;
  if (!userId) return send({ error: "Entre de novo no sistema e tente outra vez." }, 401);

  const body = (await request.json().catch(() => null)) as { orderId?: unknown; action?: unknown; serviceId?: unknown; cpf?: unknown } | null;
  const orderId = typeof body?.orderId === "string" && UUID.test(body.orderId) ? body.orderId : "";
  const action = body?.action;
  if (!orderId || (action !== "cotar" && action !== "comprar" && action !== "atualizar")) return send({ error: "Pedido ou ação inválidos." }, 400);

  let order: LabelOrder;
  try {
    order = await labelOrder<LabelOrder>(orderId, userId);
  } catch (error) {
    const msg = error instanceof Error && /permiss/i.test(error.message) ? "Só gestão e atendimento geram etiqueta." : "Pedido não encontrado.";
    return send({ error: msg }, 403);
  }

  const config = shippingConfig();
  if (!config) return send({ error: "O Melhor Envio não está configurado no site (variáveis na Vercel)." }, 503);
  const shipping: Shipping = order.shipping ?? {};
  const cep = onlyDigits(order.address?.cep ?? "");
  const pieces = order.items.length || 1;

  if (order.delivery !== "entrega" || cep.length !== 8) return send({ error: "Este pedido não tem endereço de entrega completo." }, 422);

  if (action === "cotar") {
    try {
      const options = await quoteLabel(config, cep, order.total_cents, pieces);
      if (!options.length) return send({ error: "Nenhuma modalidade disponível para este CEP." }, 422);
      return send({ options, shipping: publicShipping(shipping), sandbox: config.environment === "sandbox", hasCpf: Boolean(cpfOf(order)) });
    } catch (error) {
      return send({ error: error instanceof Error ? error.message : "Cotação indisponível agora." }, 502);
    }
  }

  // Daqui para baixo mexe no Melhor Envio: só pedido pago e de verdade.
  if (order.mode !== "live" || order.payment_status !== "aprovado") return send({ error: "Só dá para gerar etiqueta de pedido pago." }, 409);

  let step = "inicio";
  const save = (patch: Shipping, kind: string, detail: Record<string, unknown> = {}) =>
    labelSave(orderId, userId, { ...patch, environment: config.environment, updated_at: new Date().toISOString() }, kind, detail);

  try {
    if (action === "atualizar") {
      if (!shipping.me_id || shipping.status !== "gerada") return send({ error: "Este pedido ainda não tem etiqueta gerada." }, 409);
      step = "rastreio";
      const [url, track] = await Promise.all([printUrl(config, shipping.me_id), trackingCode(config, shipping.me_id)]);
      const patch: Shipping = { print_url: url ?? shipping.print_url, tracking: track.tracking ?? shipping.tracking };
      await save(patch, "etiqueta_rastreio");
      return send({ shipping: publicShipping({ ...shipping, ...patch }) });
    }

    // comprar
    if (shipping.status === "gerada") return send({ shipping: publicShipping(shipping) });
    if (!senderConfig()) return send({ error: "Falta o documento do remetente: MELHOR_ENVIO_REMETENTE_DOCUMENTO na Vercel." }, 503);

    // CPF digitado pela equipe vale mais que o guardado (corrige um CPF recusado).
    const typed = typeof body?.cpf === "string" ? onlyDigits(body.cpf) : "";
    if (typed && !validCpf(typed)) return send({ error: "Esse CPF não é válido. Confira os 11 números.", needCpf: true }, 422);
    let cpf = typed || cpfOf(order);
    if (!cpf) return send({ error: "Informe o CPF do cliente (o Melhor Envio exige para a declaração de conteúdo).", needCpf: true }, 422);
    if (typed && typed !== onlyDigits(order.shipping?.cpf ?? "")) {
      await save({ cpf: typed }, "etiqueta_cpf");
      cpf = typed;
    }

    let current: Shipping = { ...shipping };
    const serviceId = typeof body?.serviceId === "string" && /^\d{1,4}$/.test(body.serviceId) ? body.serviceId : current.service_id;
    if (!serviceId) return send({ error: "Escolha a modalidade de envio." }, 400);

    // Cotação fresca para guardar o nome e o preço da modalidade escolhida.
    step = "cotacao";
    const options = await quoteLabel(config, cep, order.total_cents, pieces);
    const chosen = options.find((o) => o.id === serviceId);
    if (!chosen) return send({ error: "Essa modalidade não está disponível para este CEP. Cote de novo." }, 422);

    // Um envio no carrinho com outra modalidade é refeito; se já foi pago, segue com ele.
    if (!current.me_id || (current.status === "carrinho" && current.service_id !== serviceId)) {
      step = "carrinho";
      const cart = await addToCart(config, order, cpf, serviceId);
      current = { ...current, ...cart, service_id: serviceId, service: `${chosen.carrier} ${chosen.service}`, status: "carrinho" };
      await save(current, "etiqueta_carrinho", { servico: current.service, preco_cents: current.price_cents ?? chosen.priceCents });
    }
    const meId = current.me_id as string;

    if (current.status === "carrinho") {
      step = "pagamento";
      await payLabel(config, meId);
      current = { ...current, status: "paga" };
      await save({ status: "paga" }, "etiqueta_comprada", { servico: current.service, preco_cents: current.price_cents ?? chosen.priceCents });
    }

    step = "geracao";
    await generateLabel(config, meId);
    step = "impressao";
    const [url, track] = await Promise.all([printUrl(config, meId), trackingCode(config, meId).catch(() => ({ tracking: undefined }))]);
    current = { ...current, status: "gerada", print_url: url, tracking: track.tracking };
    await save({ status: "gerada", print_url: url, tracking: track.tracking }, "etiqueta_gerada", { servico: current.service, rastreio: track.tracking ?? null });
    return send({ shipping: publicShipping(current) });
  } catch (error) {
    const message = error instanceof LabelError ? error.message : "Falha ao falar com o Melhor Envio. Tente de novo.";
    await labelSave(orderId, userId, {}, "etiqueta_erro", { etapa: step, mensagem: message.slice(0, 300) }).catch(() => undefined);
    // Erro de CPF (ex.: cliente com o mesmo CPF do remetente): o painel mostra o campo de novo.
    return send({ error: message, step, ...(/cpf|documento|document/i.test(message) ? { needCpf: true } : {}) }, 502);
  }
}

/** CPF corrigido pela equipe primeiro; depois o que o cliente digitou no checkout. */
function cpfOf(order: LabelOrder) {
  const typed = onlyDigits(order.shipping?.cpf ?? "");
  if (validCpf(typed)) return typed;
  const fromCheckout = onlyDigits(order.address?.cpf ?? "");
  return validCpf(fromCheckout) ? fromCheckout : "";
}

/** O que volta para o painel: sem CPF. */
function publicShipping(s: Shipping) {
  const { cpf: _cpf, ...rest } = s;
  void _cpf;
  return rest;
}
