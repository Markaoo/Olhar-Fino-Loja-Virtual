"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { CartLine, lensSummary } from "@/components/CartLine";
import { ShippingEstimate } from "@/components/ShippingEstimate";
import { PrescriptionPhoto } from "@/components/PrescriptionPhoto";
import { unavailable } from "@/lib/catalog";
import { useCart } from "@/lib/cart";
import { FramePromo } from "./FramePromo";
import {
  emptyCustomer,
  maskCep,
  maskCpf,
  maskPhone,
  onlyDigits,
  validateCustomer,
  type CheckoutRequest,
  type CheckoutResponse,
  type CustomerForm,
  type Delivery,
  type PaymentMethod,
} from "@/lib/checkout";
import { applyCoupon as priceWithCoupon, couponLabel, findCoupon, type Coupon } from "@/lib/coupon";
import { formatPrice } from "@/lib/format";
import { prescriptionText, productionDays } from "@/lib/lenses";
import { saveOrder, type OrderSnapshot } from "@/lib/orders";
import { whatsappLink } from "@/lib/store";
import { metaCookies, readConsent, sessionId, track, trackOnce, visitSource } from "@/lib/analytics";
import { normalizePhone } from "@/lib/tracking-rules";
import styles from "@/app/checkout/checkout.module.css";

type Errors = Partial<Record<keyof CustomerForm, string>>;

export function CheckoutForm({ live, shippingEnabled = false, photoEnabled = false }: { live: boolean; shippingEnabled?: boolean; photoEnabled?: boolean }) {
  const router = useRouter();
  const { items, subtotalCents } = useCart();
  const [form, setForm] = useState<CustomerForm>(emptyCustomer);
  // Desde 07/12/2026 todo pedido é enviado para o endereço do cliente, com frete grátis (decisão do dono).
  const delivery: Delivery = "entrega";
  const [payment, setPayment] = useState<PaymentMethod>("pix");
  const [errors, setErrors] = useState<Errors>({});
  const [sending, setSending] = useState(false);
  const [photo, setPhoto] = useState("");
  const [photoBusy, setPhotoBusy] = useState(false);
  const [serverError, setServerError] = useState("");
  const [cepStatus, setCepStatus] = useState<"" | "buscando" | "ok" | "erro">("");
  // Cupom: aceita também ?cupom=CODIGO no link (PRIMEIRACOMPRA, DUPLA99). A primeira compra é conferida no servidor.
  const [couponInput, setCouponInput] = useState("");
  const [coupon, setCoupon] = useState<Coupon | null>(null);
  const [couponMsg, setCouponMsg] = useState("");
  // Enquanto a pessoa não mexe no campo, o checkout escolhe sozinho o cupom que dá mais
  // desconto: o do link/da página ou o DUPLA99, quando há 2 óculos de grau no carrinho.
  const couponTouched = useRef(false);
  const cartKey = items.map((i) => `${i.id}:${i.config.use}`).join("|");
  useEffect(() => {
    if (couponTouched.current || !items.length) return;
    let saved: Coupon | null = null;
    try {
      saved = findCoupon(new URLSearchParams(window.location.search).get("cupom") ?? sessionStorage.getItem("olharfino:cupom"));
    } catch {
      /* ignora */
    }
    // Cupom do link só entra se valer para este carrinho (ex.: não vale só com itens da oferta R$ 49).
    const best = saved && priceWithCoupon(saved, items).ok ? saved : null;
    setCoupon(best);
    setCouponInput(best?.code ?? "");
    // cartKey resume o que importa nos itens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cartKey]);
  const applyCoupon = () => {
    const found = findCoupon(couponInput);
    setCoupon(found);
    setCouponMsg(found ? "" : couponInput.trim() ? "Cupom não encontrado." : "");
    if (found) setCouponInput(found.code);
  };
  const lastCep = useRef("");
  // Lead do checkout: se a pessoa não terminar, a equipe pode chamar no WhatsApp (ver /privacidade).
  const [leadId] = useState(() => {
    try {
      const saved = sessionStorage.getItem("olharfino:lead");
      if (saved) return saved;
      const id = crypto.randomUUID();
      sessionStorage.setItem("olharfino:lead", id);
      return id;
    } catch {
      return crypto.randomUUID();
    }
  });
  const leadSent = useRef("");
  const leadFirst = useRef(true);
  const leadPhone = normalizePhone(form.phone);
  const leadStep = onlyDigits(form.cep).length === 8 ? "endereco" : "dados";
  const leadKey = items.length && leadPhone && form.name.trim().length >= 2
    ? JSON.stringify([form.name.trim(), leadPhone, form.email.trim(), leadStep, items.map((i) => i.id), subtotalCents])
    : "";

  useEffect(() => {
    if (items.length) trackOnce(`checkout-${sessionId()}`, "begin_checkout", { value: subtotalCents, pixel: { num_items: items.length } });
    // Só na entrada da página.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items.length > 0]);

  useEffect(() => {
    if (!leadKey || leadKey === leadSent.current) return;
    const timer = setTimeout(() => {
      leadSent.current = leadKey;
      const first = leadFirst.current;
      leadFirst.current = false;
      const src = visitSource();
      void fetch("/api/lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        keepalive: true,
        body: JSON.stringify({
          id: leadId, session: sessionId(), name: form.name.trim(), phone: leadPhone, email: form.email.trim(),
          cart: items.map((i) => ({ name: i.product.name, color: i.variant.colorName, totalCents: i.totalCents })),
          total: subtotalCents, step: leadStep, source: src.source, campaign: src.campaign,
          first, consent: readConsent() !== "nao", ...metaCookies(),
        }),
      }).catch(() => {});
      if (first) track("lead", { value: subtotalCents, eventId: `lead-${leadId}` });
    }, 1200);
    return () => clearTimeout(timer);
    // leadKey já resume o que muda.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leadKey]);


  const set = (key: keyof CustomerForm, value: string) => setForm((f) => ({ ...f, [key]: value }));

  const lookupCep = async (masked: string) => {
    const cep = onlyDigits(masked);
    if (cep.length !== 8 || cep === lastCep.current) return;
    lastCep.current = cep;
    setCepStatus("buscando");
    try {
      const res = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
      const data = (await res.json()) as { erro?: boolean; logradouro?: string; bairro?: string; localidade?: string; uf?: string };
      if (data.erro) throw new Error("CEP não encontrado");
      setForm((f) => ({
        ...f,
        street: data.logradouro || f.street,
        district: data.bairro || f.district,
        city: data.localidade || f.city,
        state: data.uf || f.state,
      }));
      setCepStatus("ok");
      document.getElementById("f-number")?.focus();
    } catch {
      setCepStatus("erro");
    }
  };

  if (items.length === 0) {
    return (
      <div className="container section" style={{ textAlign: "center" }}>
        <h1>Seu carrinho está vazio</h1>
        <Link href="/catalogo" className="btn btn-primary">
          Ver armações
        </Link>
      </div>
    );
  }

  if (items.some(i => unavailable(i.variant))) return <div className="container section">
    <h1>Uma peça ficou indisponível</h1>
    <Link className="btn btn-primary" href="/carrinho">Revisar carrinho</Link>
  </div>;

  const couponResult = coupon ? priceWithCoupon(coupon, items) : null;
  const couponProblem = couponResult && !couponResult.ok ? couponResult.error : "";
  const discountCents = couponResult?.ok ? couponResult.discountCents : 0;
  const total = subtotalCents - discountCents;
  const canAttach = photoEnabled && items.some(i => i.config.use === "grau");
  const attached = canAttach && Boolean(photo);
  const needsPrescription = items.some((i) => i.config.use === "grau" && i.config.prescriptionMethod !== "digitar");
  const days = items
    .map((i) => productionDays(i.config))
    .reduce<[number, number] | null>((acc, d) => (!d ? acc : !acc ? d : [Math.max(acc[0], d[0]), Math.max(acc[1], d[1])]), null);

  const whatsappFallback = () => {
    const lines = items.map((item, i) => `${i + 1}. ${item.product.name} (${item.variant.colorName}) - ${formatPrice(item.totalCents)}\n   ${lensSummary(item).join("; ")}`);
    return whatsappLink(["Olá! Quero fechar este pedido pelo WhatsApp:", ...lines, `Total: ${formatPrice(total)}`].join("\n"));
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (photoBusy || sending) return;
    setServerError("");
    const found = validateCustomer(form, delivery);
    setErrors(found);
    const first = Object.keys(found)[0];
    if (first) {
      document.getElementById(`f-${first}`)?.focus();
      return;
    }

    const payload: CheckoutRequest = {
      items: items.map((i) => {
        const { prescription: _omit, ...config } = i.config;
        void _omit;
        return { slug: i.slug, variantId: i.variant.id, config };
      }),
      customer: form,
      ...(attached ? { prescriptionPhoto: photo } : {}),
      delivery,
      payment,
      ...(coupon && !couponProblem ? { coupon: coupon.code } : {}),
    };

    setSending(true);
    track("submit_checkout", { value: total, pixel: { payment_type: payment } });
    let data: CheckoutResponse;
    try {
      const res = await fetch("/api/checkout", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      data = (await res.json()) as CheckoutResponse;
      if (res.status === 409) router.refresh();
    } catch {
      data = { ok: false, error: "Sem conexão. Confira a internet e tente de novo." };
    }

    if (!data.ok) {
      setSending(false);
      setServerError(data.error);
      if (data.fields) setErrors(data.fields);
      if (data.couponError) setCouponMsg(data.couponError);
      return;
    }

    const snapshot: OrderSnapshot = {
      ref: data.ref,
      createdAt: Date.now(),
      mode: data.mode,
      payment: data.payment,
      delivery,
      address: [
        `${form.street.trim()}, ${form.number.trim()}`,
        form.complement.trim(),
        form.district.trim(),
        `${form.city.trim()}/${form.state.trim().toUpperCase()}`,
        `CEP ${maskCep(form.cep)}`,
      ]
        .filter(Boolean)
        .join(" · "),
      firstName: form.name.trim().split(/\s+/)[0],
      totalCents: data.totalCents,
      items: items.map((i) => ({
        name: i.product.name,
        color: i.variant.colorName,
        image: i.variant.images[0],
        lines: lensSummary(i),
        totalCents: i.totalCents,
        prescription: i.config.prescription ? prescriptionText(i.config.prescription) : undefined,
      })),
      needsPrescription: needsPrescription && !attached,
      photoAttached: attached,
      productionDays: days,
      status: "pendente",
      ...(data.mode === "live" && data.payment === "pix" ? { orderId: data.orderId, pix: data.pix } : {}),
    };
    saveOrder(snapshot);
    track("order_created", { value: data.totalCents });
    try {
      sessionStorage.removeItem("olharfino:lead");
    } catch {
      /* ignora */
    }
    void fetch("/api/lead", { method: "POST", headers: { "Content-Type": "application/json" }, keepalive: true, body: JSON.stringify({ id: leadId, ref: data.ref }) }).catch(() => {});

    if (data.mode === "live" && data.payment === "cartao") {
      window.location.href = data.redirectUrl;
      return;
    }
    router.push(`/pedido/${data.ref}`);
  };

  const field = (key: keyof CustomerForm, label: string, props: React.InputHTMLAttributes<HTMLInputElement> & { wide?: boolean } = {}) => {
    const { wide, ...inputProps } = props;
    return (
      <label className={styles.field} data-wide={wide}>
        <span>{label}</span>
        <input
          id={`f-${key}`}
          name={key}
          value={form[key]}
          aria-invalid={Boolean(errors[key])}
          aria-describedby={errors[key] ? `e-${key}` : undefined}
          onChange={(e) => {
            const value = key === "phone" ? maskPhone(e.target.value) : key === "cpf" ? maskCpf(e.target.value) : key === "cep" ? maskCep(e.target.value) : key === "state" ? e.target.value.toUpperCase().slice(0, 2) : e.target.value;
            set(key, value);
            if (key === "cep") void lookupCep(value);
          }}
          {...inputProps}
        />
        {errors[key] && (
          <small id={`e-${key}`} className={styles.error}>
            {errors[key]}
          </small>
        )}
      </label>
    );
  };

  return (
    <div className="container section" style={{ paddingTop: "2rem" }}>
      {!live && (
        <p className={styles.demo} role="note">
          Pagamento em <strong>modo de teste</strong>: nenhum valor é cobrado. Você vê todas as etapas, inclusive a confirmação.
        </p>
      )}
      <ol className={styles.progress} aria-label="Etapas da compra">
        <li data-done="true">Carrinho</li>
        <li data-current="true">Dados e pagamento</li>
        <li>Confirmação</li>
      </ol>
      <h1>Finalizar compra</h1>

      <form className={styles.grid} onSubmit={submit} noValidate>
        <div className={styles.steps}>
          <FramePromo items={items} show="applied" />
          <section className={styles.card} aria-labelledby="s1">
            <h2 id="s1">
              <span className={styles.num}>1</span> Seus dados
            </h2>
            <div className={styles.fields}>
              {/* Celular primeiro (dono, 20/12/2026): é o contato que a equipe usa no WhatsApp. */}
              {field("phone", "Celular com DDD (WhatsApp)", { type: "tel", autoComplete: "tel-national", inputMode: "tel", placeholder: "(11) 90000-0000", wide: true })}
              {field("name", "Nome completo", { autoComplete: "name", wide: true })}
              {field("email", "E-mail", { type: "email", autoComplete: "email", inputMode: "email" })}
              {field("cpf", "CPF", { inputMode: "numeric", placeholder: "000.000.000-00" })}
            </div>
            <p className={styles.small}>Usamos o celular para avisar quando o pedido estiver pronto. Nada de spam. O CPF vai só na etiqueta de envio, como pedem as transportadoras.</p>
            <p className={styles.small}>
              Se você não concluir a compra, a nossa equipe pode te chamar no WhatsApp para ajudar com este pedido. Guardamos nome e celular por até 30 dias.
            </p>
          </section>

          <section className={styles.card} aria-labelledby="s2">
            <h2 id="s2">
              <span className={styles.num}>2</span> Endereço de entrega
            </h2>
            <div className={styles.option} data-checked="true">
              <TruckIcon />
              <span>
                <strong>Entrega em casa, em todo o Brasil</strong>
                <small>Enviamos depois que o pedido fica pronto. O código de rastreio chega pelo WhatsApp.</small>
              </span>
              <em>Frete grátis</em>
            </div>
            <div className={styles.fields}>
                {field("cep", "CEP", { inputMode: "numeric", autoComplete: "postal-code", placeholder: "00000-000" })}
                <p className={styles.cepHint} aria-live="polite">
                  {cepStatus === "buscando" && "Buscando endereço..."}
                  {cepStatus === "ok" && "Endereço preenchido. Confira e complete o número."}
                  {cepStatus === "erro" && "Não achamos esse CEP. Preencha o endereço à mão."}
                  {cepStatus === "" && (
                    <a href="https://buscacepinter.correios.com.br/" target="_blank" rel="noopener noreferrer">
                      Não sei meu CEP
                    </a>
                  )}
                </p>
                {field("street", "Rua", { autoComplete: "address-line1", wide: true })}
                {field("number", "Número", { inputMode: "numeric" })}
                {field("complement", "Complemento (opcional)", { autoComplete: "address-line2" })}
                {field("district", "Bairro")}
                {field("city", "Cidade", { autoComplete: "address-level2" })}
                {field("state", "UF", { autoComplete: "address-level1", placeholder: "SP" })}
            </div>
            {shippingEnabled && onlyDigits(form.cep).length === 8 && (
              <ShippingEstimate
                key={onlyDigits(form.cep)}
                cep={onlyDigits(form.cep)}
                itemValuesCents={items.map((i) => i.totalCents)}
                productionDays={days ?? undefined}
              />
            )}
          </section>

          {canAttach && <section className={styles.card} aria-label="Anexo do pedido"><PrescriptionPhoto photo={photo} onChange={setPhoto} onBusy={setPhotoBusy} disabled={sending} /></section>}
          <section className={styles.card} aria-labelledby="s3">
            <h2 id="s3">
              <span className={styles.num}>3</span> Pagamento
            </h2>
            <div className={styles.options}>
              <label className={styles.option} data-checked={payment === "pix"}>
                <input type="radio" name="payment" checked={payment === "pix"} onChange={() => setPayment("pix")} />
                <span>
                  <strong>Pix</strong>
                  <small>QR Code e código copia e cola na próxima tela. A confirmação chega em segundos.</small>
                </span>
                <PixIcon />
              </label>
              <label className={styles.option} data-checked={payment === "cartao"}>
                <input type="radio" name="payment" checked={payment === "cartao"} onChange={() => setPayment("cartao")} />
                <span>
                  <strong>Cartão de crédito</strong>
                  <small>Você digita o cartão no ambiente seguro do Mercado Pago, com opção de parcelamento.</small>
                </span>
                <CardIcon />
              </label>
            </div>
            <p className={styles.secure}>
              <LockIcon /> Pagamento processado pelo Mercado Pago. O site não vê nem guarda os dados do seu cartão.
            </p>
          </section>
        </div>

        <aside className={styles.summary} aria-label="Resumo do pedido">
          <h2>Resumo</h2>
          <ul className={styles.items}>
            {items.map((item) => (
              <CartLine key={item.id} item={item} compact />
            ))}
          </ul>
          <div className={styles.row}>
            <span>Subtotal</span>
            <span>{formatPrice(subtotalCents)}</span>
          </div>
          <div className={styles.row}>
            <span>Entrega</span>
            <span className={styles.free}>Grátis</span>
          </div>
          <div className={styles.coupon}>
            <label htmlFor="f-coupon">Cupom de desconto</label>
            <div>
              <input
                id="f-coupon"
                value={couponInput}
                placeholder="Se tiver, digite aqui"
                autoCapitalize="characters"
                aria-invalid={Boolean(couponMsg)}
                aria-describedby={couponMsg ? "e-coupon" : undefined}
                onChange={(e) => {
                  couponTouched.current = true;
                  setCouponInput(e.target.value.toUpperCase());
                  setCouponMsg("");
                  if (coupon) setCoupon(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    applyCoupon();
                  }
                }}
              />
              {coupon ? (
                <button type="button" onClick={() => { couponTouched.current = true; setCoupon(null); setCouponInput(""); setCouponMsg(""); }}>Remover</button>
              ) : (
                <button type="button" onClick={applyCoupon}>Aplicar</button>
              )}
            </div>
            {couponMsg && <small id="e-coupon" className={styles.error}>{couponMsg}</small>}
            {coupon && !couponMsg && couponProblem && <small className={styles.error}>{couponProblem}</small>}
            {coupon && !couponMsg && !couponProblem && <small className={styles.couponOk}>Cupom aplicado: {couponLabel(coupon)}</small>}
          </div>
          {coupon && discountCents > 0 && (
            <div className={styles.row}>
              <span>Cupom {coupon.code}</span>
              <span className={styles.free}>− {formatPrice(discountCents)}</span>
            </div>
          )}
          <div className={`${styles.row} ${styles.total}`}>
            <span>Total</span>
            <span>{formatPrice(total)}</span>
          </div>
          <p className={styles.small}>
            {days
              ? `Lentes prontas em ${days[0]} a ${days[1]} dias úteis depois da receita conferida. Depois disso, enviamos para o seu endereço.`
              : "Enviamos assim que o pedido for separado."}{" "}
            O prazo do transporte depende do CEP.
          </p>
          {needsPrescription && !attached && <p className={styles.small}>Você também pode enviar a receita pelo WhatsApp após a compra.</p>}
          {serverError && (
            <p className={styles.serverError} role="alert">
              {serverError}
            </p>
          )}
          <button type="submit" className="btn btn-primary" style={{ width: "100%" }} disabled={sending || photoBusy} aria-busy={sending}>
            {sending ? "Gerando pagamento..." : payment === "pix" ? `Pagar ${formatPrice(total)} com Pix` : "Ir para o pagamento com cartão"}
          </button>
          <a className={styles.back} href={whatsappFallback()} target="_blank" rel="noopener noreferrer" onClick={() => track("whatsapp_click", { value: total })}>
            Prefere fechar pelo WhatsApp?
          </a>
          <Link href="/carrinho" className={styles.back}>
            Voltar ao carrinho
          </Link>
          <div style={{ marginTop: "1.25rem" }}>
            <FramePromo items={items} show="offer" picker={false} />
          </div>
        </aside>
      </form>
    </div>
  );
}

function PixIcon() {
  return (
    <svg className={styles.payIcon} viewBox="0 0 32 32" aria-hidden="true">
      <path
        fill="#32BCAD"
        d="M23.6 22.9a3.9 3.9 0 0 1-2.8-1.2l-4-4a.8.8 0 0 0-1.1 0l-4 4a3.9 3.9 0 0 1-2.8 1.2h-.8l5.1 5.1a4 4 0 0 0 5.7 0l5.1-5.1h-.4zM8.9 9.1a3.9 3.9 0 0 1 2.8 1.2l4 4a.8.8 0 0 0 1.1 0l4-4a3.9 3.9 0 0 1 2.8-1.2h.4L18.9 4a4 4 0 0 0-5.7 0L8.1 9.1h.8zm19.1 4.1-3.1-3.1h-1.3a2.6 2.6 0 0 0-1.9.8l-4 4a1.9 1.9 0 0 1-2.6 0l-4-4a2.6 2.6 0 0 0-1.9-.8H7.4L4.3 13.2a4 4 0 0 0 0 5.7l3.1 3.1h1.5a2.6 2.6 0 0 0 1.9-.8l4-4a1.9 1.9 0 0 1 2.6 0l4 4a2.6 2.6 0 0 0 1.9.8h1.3l3.1-3.1a4 4 0 0 0 0-5.7z"
      />
    </svg>
  );
}

function CardIcon() {
  return (
    <svg className={styles.payIcon} viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <rect x="3" y="7" width="26" height="18" rx="3" />
      <path d="M3 13h26M8 20h6" />
    </svg>
  );
}

function TruckIcon() {
  return (
    <svg className={styles.payIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 7h11v9H3z M14 10h4l3 3v3h-7z M7 18.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z M17 18.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z" />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <rect x="5" y="11" width="14" height="10" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </svg>
  );
}
