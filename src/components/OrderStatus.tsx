"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { clearCart } from "@/lib/cart";
import { trackOnce } from "@/lib/analytics";
import type { PaymentStatus } from "@/lib/checkout";
import { formatPrice } from "@/lib/format";
import { loadOrder, pruneOrders, updateOrder, type OrderSnapshot } from "@/lib/orders";
import { store, whatsappLink } from "@/lib/store";
import { ProductPhoto } from "./ProductPhoto";
import styles from "./OrderStatus.module.css";

const POLL_MS = 5000;
const POLL_LIMIT_MS = 30 * 60 * 1000;

function orderMessage(order: OrderSnapshot): string {
  const lines = order.items.map(
    (item, i) =>
      `${i + 1}. ${item.name} (${item.color}) - ${formatPrice(item.totalCents)}\n   ${item.lines.join("; ")}${item.prescription ? `\n   Receita: ${item.prescription}` : ""}`,
  );
  return [
    `Olá! Sou ${order.firstName}. Meu pedido no site é o ${order.ref}${order.mode === "demo" ? " (teste)" : ""}.`,
    ...lines,
    `Total: ${formatPrice(order.totalCents)}`,
    `Entrega: ${order.delivery === "retirada" ? "retirar na loja" : "entrega em casa (frete grátis)"}`,
    order.delivery === "entrega" && order.address ? `Endereço: ${order.address}` : "",
    order.needsPrescription ? "Vou mandar a foto da receita aqui." : "",
  ]
    .filter(Boolean)
    .join("\n");
}

export function OrderStatus({ orderRef }: { orderRef: string }) {
  const params = useSearchParams();
  const [order, setOrder] = useState<OrderSnapshot | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [status, setStatus] = useState<PaymentStatus>("pendente");
  const [checking, setChecking] = useState(false);
  const [copied, setCopied] = useState(false);
  const [checkError, setCheckError] = useState("");
  const started = useRef(Date.now());

  // O Mercado Pago devolve "null" nesses campos quando o cliente volta sem pagar.
  const rawPaymentId = params.get("payment_id") ?? params.get("collection_id");
  const cardPaymentId = rawPaymentId && /^\d+$/.test(rawPaymentId) ? rawPaymentId : null;
  const cardReturnStatus = params.get("status") ?? params.get("collection_status");

  const approve = useCallback(() => {
    setStatus("aprovado");
    setOrder((o) => (o ? updateOrder(o.ref, { status: "aprovado" }) ?? o : o));
    clearCart();
  }, []);

  useEffect(() => {
    pruneOrders();
    const saved = loadOrder(orderRef);
    setOrder(saved);
    if (saved) setStatus(saved.status);
    setLoaded(true);
  }, [orderRef]);

  useEffect(() => {
    // Compra paga: conta uma vez por pedido. O número do pedido é o eventID (casa com o servidor).
    if (order && order.mode === "live" && status === "aprovado")
      trackOnce(`compra-${order.ref}`, "purchase", { value: order.totalCents, eventId: order.ref, pixel: { num_items: order.items.length } });
  }, [order, status]);

  const check = useCallback(async () => {
    if (!order || order.mode !== "live") return;
    const query = order.payment === "pix" ? `pedido=${encodeURIComponent(order.orderId ?? "")}` : `pagamento=${encodeURIComponent(cardPaymentId ?? "")}`;
    if (order.payment === "cartao" && !cardPaymentId) return;
    setChecking(true);
    try {
      const res = await fetch(`/api/pagamento?ref=${encodeURIComponent(order.ref)}&${query}`, { cache: "no-store" });
      const data = (await res.json()) as { status?: PaymentStatus; error?: string };
      if (!res.ok || !data.status) throw new Error(data.error);
      setCheckError("");
      if (data.status === "aprovado") approve();
      else {
        setStatus(data.status);
        updateOrder(order.ref, { status: data.status });
      }
    } catch (error) {
      setCheckError(error instanceof Error && error.message ? error.message : "Não deu para consultar agora.");
    } finally {
      setChecking(false);
    }
  }, [order, cardPaymentId, approve]);

  // Pix: consulta a cada 5 s enquanto estiver pendente. Cartão: consulta uma vez na volta do Mercado Pago.
  useEffect(() => {
    if (!order || order.mode !== "live" || status !== "pendente") return;
    void check();
    if (order.payment !== "pix") return;
    const timer = window.setInterval(() => {
      if (Date.now() - started.current > POLL_LIMIT_MS) window.clearInterval(timer);
      else void check();
    }, POLL_MS);
    return () => window.clearInterval(timer);
    // check muda junto com order; status controla o fim.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [order?.ref, order?.mode, status]);

  if (!loaded) return <div className="container section" aria-busy="true" />;

  if (!order) {
    return (
      <div className={`container section ${styles.narrow}`}>
        <span className="eyebrow">Pedido {orderRef}</span>
        <h1>Não encontramos os detalhes deste pedido neste aparelho</h1>
        <p>Se você pagou, está tudo certo: o pagamento fica registrado no Mercado Pago. Mande o número do pedido no WhatsApp que a equipe confirma.</p>
        <a className="btn btn-primary" href={whatsappLink(`Olá! Quero saber do meu pedido ${orderRef}.`)} target="_blank" rel="noopener noreferrer">
          Falar no WhatsApp
        </a>
      </div>
    );
  }

  const isDemo = order.mode === "demo";
  const cardAbandoned = order.payment === "cartao" && !isDemo && !cardPaymentId && cardReturnStatus !== null;

  if (status === "aprovado") {
    return (
      <div className={`container section ${styles.narrow}`}>
        <div className={styles.success} aria-hidden="true">
          <svg viewBox="0 0 52 52">
            <circle cx="26" cy="26" r="24" />
            <path d="M15 27l7 7 15-16" />
          </svg>
        </div>
        <span className="eyebrow">{isDemo ? "Pedido de teste · nada foi cobrado" : "Pagamento aprovado"}</span>
        <h1>Obrigado, {order.firstName}! Pedido confirmado.</h1>
        <p className={styles.ref}>
          Número do pedido: <strong>{order.ref}</strong>
        </p>

        <ol className={styles.next}>
          {order.photoAttached && <li><strong>Receita recebida.</strong> A equipe vai conferir a foto antes da montagem.</li>}
          {order.needsPrescription && (
            <li>
              <strong>Mande a receita.</strong> Pelo WhatsApp, com uma foto nítida do papel. A equipe confere antes de fazer as lentes.
            </li>
          )}
          <li>
            <strong>Produção.</strong>{" "}
            {order.productionDays
              ? `As lentes ficam prontas em ${order.productionDays[0]} a ${order.productionDays[1]} dias úteis depois da receita conferida.`
              : "A equipe separa o seu pedido e avisa quando estiver pronto."}
          </li>
          <li>
            <strong>{order.delivery === "retirada" ? "Retirada na Lapa." : "Envio grátis."}</strong>{" "}
            {order.delivery === "retirada"
              ? `A gente avisa pelo WhatsApp. Endereço: ${store.address.street}, ${store.address.district}.`
              : `Assim que ficar pronto, enviamos para o seu endereço${order.address ? ` (${order.address})` : ""} e mandamos o código de rastreio pelo WhatsApp.`}
          </li>
        </ol>

        <a className="btn btn-primary" href={whatsappLink(orderMessage(order))} target="_blank" rel="noopener noreferrer">
          {order.needsPrescription ? "Enviar pedido e receita no WhatsApp" : "Enviar o pedido para a loja no WhatsApp"}
        </a>
        <p className={styles.small}>A mensagem já vai pronta com o número do pedido{order.items.some((i) => i.prescription) ? " e a receita que você digitou" : ""}.</p>

        <OrderItems order={order} />
        <Link href="/catalogo" className={styles.link}>
          Continuar navegando
        </Link>
      </div>
    );
  }

  return (
    <div className={`container section ${styles.narrow}`}>
      <span className="eyebrow">Pedido {order.ref}</span>
      <h1>{order.payment === "pix" ? "Pague com Pix para confirmar" : "Pagamento com cartão"}</h1>
      <p className={styles.total}>
        Total: <strong>{formatPrice(order.totalCents)}</strong>
      </p>

      {isDemo && (
        <div className={styles.panel}>
          <p className={styles.demoTag}>Modo de teste</p>
          <p>
            O pagamento online ainda está em teste e <strong>nada é cobrado</strong>. Quando o Mercado Pago for ligado, aqui aparece{" "}
            {order.payment === "pix" ? "o QR Code do Pix e o código copia e cola" : "a confirmação do cartão"}.
          </p>
          {order.payment === "pix" && <FakeQr />}
          <button type="button" className="btn btn-primary" onClick={approve}>
            Simular pagamento aprovado
          </button>
        </div>
      )}

      {!isDemo && order.payment === "pix" && status === "pendente" && (
        <div className={styles.panel}>
          <ol className={styles.howto}>
            <li>Abra o app do seu banco e escolha pagar com Pix.</li>
            <li>Aponte a câmera para o QR Code ou cole o código.</li>
            <li>Confirme. Esta página atualiza sozinha.</li>
          </ol>
          {order.pix?.qrCodeBase64 && (
            // eslint-disable-next-line @next/next/no-img-element
            <img className={styles.qr} src={`data:image/png;base64,${order.pix.qrCodeBase64}`} alt="QR Code do Pix" width={240} height={240} />
          )}
          {order.pix?.qrCode && (
            <div className={styles.copy}>
              <label htmlFor="pix-code">Pix copia e cola</label>
              <textarea id="pix-code" readOnly value={order.pix.qrCode} rows={3} onFocus={(e) => e.currentTarget.select()} />
              <button
                type="button"
                className="btn btn-outline"
                onClick={async () => {
                  await navigator.clipboard?.writeText(order.pix?.qrCode ?? "");
                  setCopied(true);
                  window.setTimeout(() => setCopied(false), 2500);
                }}
              >
                {copied ? "Código copiado!" : "Copiar código"}
              </button>
            </div>
          )}
          {order.pix?.ticketUrl && (
            <a className={styles.link} href={order.pix.ticketUrl} target="_blank" rel="noopener noreferrer">
              Abrir o QR Code no Mercado Pago
            </a>
          )}
          <p className={styles.waiting} aria-live="polite">
            <span className={styles.spinner} aria-hidden="true" /> {checking ? "Conferindo pagamento..." : "Aguardando o pagamento"}
          </p>
          <button type="button" className="btn btn-primary" onClick={() => void check()} disabled={checking}>
            Já paguei
          </button>
          {checkError && <p className={styles.small}>{checkError}</p>}
        </div>
      )}

      {!isDemo && order.payment === "cartao" && (
        <div className={styles.panel}>
          {cardAbandoned || status === "recusado" ? (
            <>
              <p>
                <strong>O pagamento não foi concluído.</strong> Nada foi cobrado. Você pode tentar de novo com outro cartão ou pagar com Pix.
              </p>
              <Link className="btn btn-primary" href="/checkout">
                Tentar de novo
              </Link>
            </>
          ) : (
            <p aria-live="polite">
              <span className={styles.spinner} aria-hidden="true" />{" "}
              {checking ? "Conferindo o pagamento no Mercado Pago..." : "Pagamento em análise. Assim que o Mercado Pago aprovar, a gente confirma por aqui e no WhatsApp."}
            </p>
          )}
        </div>
      )}

      {status === "expirado" && (
        <div className={styles.panel}>
          <p>O código Pix expirou. Faça o pedido de novo para gerar outro.</p>
          <Link className="btn btn-primary" href="/checkout">
            Gerar novo Pix
          </Link>
        </div>
      )}

      <OrderItems order={order} />
      <a className={styles.link} href={whatsappLink(`Olá! Preciso de ajuda com o pagamento do pedido ${order.ref}.`)} target="_blank" rel="noopener noreferrer">
        Precisa de ajuda? Fale com a gente
      </a>
    </div>
  );
}

function OrderItems({ order }: { order: OrderSnapshot }) {
  return (
    <section className={styles.items} aria-label="Itens do pedido">
      <h2>Itens</h2>
      <ul>
        {order.items.map((item, i) => (
          <li key={`${item.name}-${i}`}>
            <div className={styles.thumb}>
              <ProductPhoto src={item.image} alt="" shape="redondo" sizes="72px" />
            </div>
            <div>
              <p className={styles.itemName}>
                {item.name} · {item.color}
              </p>
              <ul className={styles.itemLines}>
                {item.lines.map((l) => (
                  <li key={l}>{l}</li>
                ))}
              </ul>
            </div>
            <span className={styles.itemPrice}>{formatPrice(item.totalCents)}</span>
          </li>
        ))}
      </ul>
      <p className={styles.itemsTotal}>
        <span>Total</span>
        <strong>{formatPrice(order.totalCents)}</strong>
      </p>
    </section>
  );
}

/** Desenho de QR só para o modo de teste: não é um código de pagamento. */
function FakeQr() {
  const cells: string[] = [];
  let seed = 7;
  for (let y = 0; y < 21; y++) {
    for (let x = 0; x < 21; x++) {
      const finder = (x < 7 && y < 7) || (x > 13 && y < 7) || (x < 7 && y > 13);
      seed = (seed * 9301 + 49297) % 233280;
      if (!finder && seed / 233280 > 0.55) cells.push(`M${x} ${y}h1v1h-1z`);
    }
  }
  const finder = (x: number, y: number) => `M${x} ${y}h7v7h-7zM${x + 1} ${y + 1}v5h5v-5zM${x + 2} ${y + 2}h3v3h-3z`;
  return (
    <div className={styles.fakeQr} role="img" aria-label="Exemplo de QR Code, modo de teste">
      <svg viewBox="-1 -1 23 23">
        <path d={`${finder(0, 0)}${finder(14, 0)}${finder(0, 14)}${cells.join("")}`} fillRule="evenodd" />
      </svg>
      <span>TESTE</span>
    </div>
  );
}
