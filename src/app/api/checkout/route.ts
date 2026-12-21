import { NextResponse } from "next/server";
import sharp from "sharp";
import { getProduct, unavailable } from "@/lib/catalog";
import { getCatalog } from "@/lib/catalog-server";
import { splitName, validateCustomer, type CheckoutRequest, type CheckoutResponse, type CustomerForm } from "@/lib/checkout";
import { createCardPreference, createPixOrder, mercadoPagoConfigured } from "@/lib/mercadopago";
import { applyCoupon, findCoupon } from "@/lib/coupon";
import { abortCheckout, attachProviderOrder, isFirstPurchase, ordersDbConfigured, saveOnlineOrder } from "@/lib/orders-db";
import { applyFramePromo, resolveItem, sanitizeConfig, type ResolvedItem } from "@/lib/pricing";
import { allow } from "@/lib/rate-limit";
import { applyPromo49, PROMO49, promo49Open } from "@/lib/promo49";
import { promo49EndsAt, readPromo49Start } from "@/lib/promo49-token";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_ITEMS = 10;

function newRef(): string {
  const d = new Date();
  const ymd = `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  const alphabet = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
  const bytes = crypto.getRandomValues(new Uint8Array(5));
  const tail = Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
  return `OF${ymd}-${tail}`;
}

function siteUrl(request: Request): string {
  const env = process.env.SITE_URL?.replace(/\/$/, "");
  return env || new URL(request.url).origin;
}

function fail(error: string, status = 400, fields?: Partial<Record<keyof CustomerForm, string>>) {
  return NextResponse.json<CheckoutResponse>({ ok: false, error, fields }, { status });
}

export async function POST(request: Request) {
  // Até 8 tentativas de pedido a cada 10 minutos por conexão.
  if (!allow("checkout", request, 8, 10 * 60_000)) {
    return fail("Muitas tentativas seguidas. Espere alguns minutos ou feche pelo WhatsApp.", 429);
  }
  let body: CheckoutRequest;
  try {
    body = (await request.json()) as CheckoutRequest;
  } catch {
    return fail("Pedido inválido.");
  }

  // Todo pedido é entregue em casa (frete grátis). O endereço é sempre obrigatório.
  const delivery = "entrega" as const;
  const payment = body.payment === "cartao" ? "cartao" : "pix";
  const customer = { ...(body.customer ?? {}) } as CustomerForm;
  for (const key of Object.keys(customer) as (keyof CustomerForm)[]) {
    if (typeof customer[key] !== "string") customer[key] = "";
  }

  const fields = validateCustomer(customer, delivery);
  if (Object.keys(fields).length) return fail("Confira os dados destacados.", 422, fields);

  if (!Array.isArray(body.items) || body.items.length === 0 || body.items.length > MAX_ITEMS) {
    return fail("Seu carrinho está vazio ou tem itens demais.");
  }

  // Preço recalculado aqui, a partir do catálogo do banco. O navegador não manda preço.
  const catalog = await getCatalog();
  const items: ResolvedItem[] = [];
  for (const [index, raw] of body.items.entries()) {
    const product = typeof raw?.slug === "string" ? getProduct(catalog, raw.slug) : undefined;
    if (!product || !product.variants.some((v) => v.id === raw.variantId)) return fail("Um dos produtos não está mais disponível.");
    const config = sanitizeConfig({ ...raw.config, prescription: undefined }, product);
    if (!config) return fail("Revise a escolha de lentes de um dos itens.");
    const resolved = resolveItem({ id: String(index), slug: product.slug, variantId: raw.variantId, config }, catalog);
    if (!resolved) return fail("Um dos produtos não está mais disponível.");
    if (unavailable(resolved.variant)) return fail(`${product.name} está indisponível. Retire a peça do carrinho para continuar.`, 409);
    if (items.some(i => i.variant.id === resolved.variant.id)) return fail("Cada armação é única. Mantenha apenas uma unidade no carrinho.", 409);
    items.push(resolved);
  }
  // Oferta R$ 49: vale se o relógio desta pessoa (cookie assinado) ainda corre, com 2 min de folga.
  const promoStart = readPromo49Start(request.headers.get("cookie"));
  const promo49 = promoStart !== null && promo49Open(promo49EndsAt(promoStart), Date.now(), PROMO49.graceMs);
  items.splice(0, items.length, ...applyFramePromo(applyPromo49(items, promo49)));

  // Cupom: reconhecido aqui e, quando é o de primeira compra, conferido no banco.
  let coupon: { code: string; percent: number; discount_cents: number; subtotal_before_cents: number } | undefined;
  if (typeof body.coupon === "string" && body.coupon.trim()) {
    const found = findCoupon(body.coupon);
    if (!found) return NextResponse.json<CheckoutResponse>({ ok: false, error: "Cupom não encontrado. Confira o código ou remova o cupom.", couponError: "Cupom não encontrado." }, { status: 422 });
    if (found.kind === "percent" && ordersDbConfigured()) {
      let first: boolean;
      try {
        first = await isFirstPurchase(customer.email.trim(), customer.cpf.replace(/\D/g, ""), customer.phone.replace(/\D/g, ""));
      } catch (error) {
        console.error("[checkout] cupom", error instanceof Error ? error.message : error);
        return fail("Não conseguimos conferir o cupom agora. Tente de novo em instantes ou remova o cupom.", 503);
      }
      if (!first) {
        const msg = `O cupom ${found.code} vale só para a primeira compra. Remova o cupom para continuar.`;
        return NextResponse.json<CheckoutResponse>({ ok: false, error: msg, couponError: msg }, { status: 422 });
      }
    }
    const before = items.reduce((sum, i) => sum + i.totalCents, 0);
    const result = applyCoupon(found, items);
    if (!result.ok) return NextResponse.json<CheckoutResponse>({ ok: false, error: result.error, couponError: result.error }, { status: 422 });
    items.splice(0, items.length, ...result.items);
    coupon = { code: found.code, percent: found.kind === "percent" ? found.percent : 0, discount_cents: result.discountCents, subtotal_before_cents: before };
  }
  const totalCents = items.reduce((sum, i) => sum + i.totalCents, 0);
  let photo: string | undefined;
  if (body.prescriptionPhoto !== undefined) {
    if (!ordersDbConfigured() || !mercadoPagoConfigured()) return fail("O envio de fotos está indisponível.", 503);
    const raw = body.prescriptionPhoto;
    if (!items.some(i => i.config.use === "grau") || typeof raw !== "string" || raw.length > 2796204 || !raw.startsWith("/9j/")) {
      return fail("Escolha uma foto válida da receita.", 422);
    }
    try {
      const jpeg = await sharp(Buffer.from(raw, "base64"), { limitInputPixels: 12000000 })
        .rotate().resize({ width: 2300, height: 2300, fit: "inside", withoutEnlargement: true }).jpeg({ quality: 90 }).toBuffer();
      if (jpeg.length > 2097152) return fail("A foto está muito grande. Escolha uma imagem menor.",422);
      photo = jpeg.toString("base64");
    } catch {
      return fail("Não foi possível ler a foto da receita. Escolha outra imagem.", 422);
    }
  }
  const ref = newRef();

  if (!mercadoPagoConfigured()) {
    return NextResponse.json<CheckoutResponse>({ ok: true, ref, mode: "demo", payment, totalCents });
  }

  if (!ordersDbConfigured()) return fail("Não conseguimos verificar o estoque agora.", 503);
  try {
    const saved = await saveOnlineOrder({ ref, mode: "live", payment, delivery, customer, items, totalCents, photo, coupon });
    if (saved.existing) return fail("Tente novamente para gerar um novo pedido.", 409);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("[checkout] banco", ref, message);
    if (message.includes("FRAME_")) return fail("A armação mudou de disponibilidade. Atualize o carrinho e escolha outra peça.", 409);
    if (message.includes("Muitos pedidos")) {
      return fail("Já recebemos vários pedidos com estes dados agora há pouco. Fale com a gente pelo WhatsApp.", 429);
    }
    return fail("Não conseguimos registrar seu pedido agora. Tente de novo em instantes ou feche pelo WhatsApp.", 503);
  }

  const { first, last } = splitName(customer.name);
  try {
    if (payment === "pix") {
      const pix = await createPixOrder({ ref, totalCents, email: customer.email.trim(), firstName: first });
      await attachProviderOrder(ref, pix.orderId).catch((error) =>
        console.error("[checkout] banco (id do Pix)", ref, error instanceof Error ? error.message : error),
      );
      if (!pix.qrCode && !pix.ticketUrl) throw new Error("Pix indisponível");
      return NextResponse.json<CheckoutResponse>({
        ok: true,
        ref,
        mode: "live",
        payment: "pix",
        totalCents,
        orderId: pix.orderId,
        pix: { qrCode: pix.qrCode, qrCodeBase64: pix.qrCodeBase64, ticketUrl: pix.ticketUrl },
      });
    }
    const card = await createCardPreference({
      ref,
      baseUrl: siteUrl(request),
      items: items.map((i) => ({
        id: `${i.product.slug}:${i.variant.id}`,
        title: [`${i.product.name} (${i.variant.colorName})`, ...i.lenses.map((l) => l.label)].join(" + "),
        unitCents: i.totalCents,
      })),
      payer: { name: first, surname: last, email: customer.email.trim() },
    });
    return NextResponse.json<CheckoutResponse>({ ok: true, ref, mode: "live", payment: "cartao", totalCents, redirectUrl: card.redirectUrl });
  } catch (error) {
    await abortCheckout(ref).catch(() => console.error("[checkout] reserva pendente", ref));
    console.error("[checkout]", ref, error instanceof Error ? error.message : error);
    return fail("Não conseguimos falar com o Mercado Pago agora. Tente de novo em instantes ou feche pelo WhatsApp.", 502);
  }
}
