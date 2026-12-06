"use client";

import Link from "next/link";
import { useState } from "react";
import { CartLine, lensSummary } from "@/components/CartLine";
import { clearCart, useCart, type ResolvedItem } from "@/lib/cart";
import { formatPrice } from "@/lib/format";
import { prescriptionText } from "@/lib/lenses";
import { store, whatsappLink } from "@/lib/store";
import styles from "./checkout.module.css";

type Delivery = "retirada" | "entrega";
type Payment = "pix" | "cartao";

interface Form {
  name: string;
  email: string;
  phone: string;
  cep: string;
  street: string;
  number: string;
  complement: string;
  district: string;
  city: string;
}

const emptyForm: Form = { name: "", email: "", phone: "", cep: "", street: "", number: "", complement: "", district: "", city: "" };

const onlyDigits = (s: string) => s.replace(/\D/g, "");

function maskPhone(raw: string) {
  const d = onlyDigits(raw).slice(0, 11);
  if (d.length <= 2) return d;
  if (d.length <= 7) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, d.length - 4)}-${d.slice(-4)}`;
}

function maskCep(raw: string) {
  const d = onlyDigits(raw).slice(0, 8);
  return d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d;
}

function validate(form: Form, delivery: Delivery): Partial<Record<keyof Form, string>> {
  const e: Partial<Record<keyof Form, string>> = {};
  if (form.name.trim().split(/\s+/).length < 2) e.name = "Informe nome e sobrenome.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) e.email = "Informe um e-mail válido.";
  const phone = onlyDigits(form.phone);
  if (phone.length < 10 || phone.length > 11) e.phone = "Informe o celular com DDD.";
  if (delivery === "entrega") {
    if (onlyDigits(form.cep).length !== 8) e.cep = "CEP com 8 números.";
    if (!form.street.trim()) e.street = "Informe a rua.";
    if (!form.number.trim()) e.number = "Informe o número.";
    if (!form.district.trim()) e.district = "Informe o bairro.";
    if (!form.city.trim()) e.city = "Informe a cidade.";
  }
  return e;
}

/**
 * Mensagem do pedido para o WhatsApp. O próprio cliente revisa e envia.
 * Inclui a receita digitada (senão ela se perderia nesta fase sem banco); não inclui e-mail.
 */
function orderMessage(items: ResolvedItem[], total: number, delivery: Delivery, payment: Payment, firstName: string) {
  const lines = items.map((item, i) => {
    const lens = lensSummary(item).join("; ");
    const rx = item.config.prescription ? `\n   ${prescriptionText(item.config.prescription)}` : "";
    return `${i + 1}. ${item.product.name} (${item.variant.colorName}) - ${formatPrice(item.totalCents)}\n   ${lens}${rx}`;
  });
  return [
    `Olá! Sou ${firstName} e montei um pedido no site:`,
    ...lines,
    `Total: ${formatPrice(total)}`,
    `Entrega: ${delivery === "retirada" ? "retirar na loja" : "entrega em casa (frete a combinar)"}`,
    `Pagamento: ${payment === "pix" ? "Pix" : "cartão"}`,
  ].join("\n");
}

export default function CheckoutPage() {
  const { items, subtotalCents } = useCart();
  const [form, setForm] = useState<Form>(emptyForm);
  const [delivery, setDelivery] = useState<Delivery>("retirada");
  const [payment, setPayment] = useState<Payment>("pix");
  const [errors, setErrors] = useState<Partial<Record<keyof Form, string>>>({});
  const [done, setDone] = useState<{ message: string; total: number } | null>(null);

  const set = (key: keyof Form, value: string) => setForm((f) => ({ ...f, [key]: value }));

  if (done) {
    return (
      <div className="container section" style={{ maxWidth: 680 }}>
        <span className="eyebrow">Pedido de demonstração</span>
        <h1>Pedido montado!</h1>
        <p>
          Esta versão do site ainda não registra pedidos nem faz cobranças: <strong>nenhum valor foi cobrado</strong>. Para concluir de verdade,
          mande o pedido para a nossa equipe pelo WhatsApp. A gente confirma estoque, receita e forma de pagamento com você.
        </p>
        <p className="muted">Total do pedido: {formatPrice(done.total)}</p>
        <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", marginTop: "1.5rem" }}>
          <a className="btn btn-primary" href={whatsappLink(done.message)} target="_blank" rel="noopener noreferrer">
            Enviar pedido no WhatsApp
          </a>
          <Link href="/catalogo" className="btn btn-outline">
            Voltar ao catálogo
          </Link>
        </div>
      </div>
    );
  }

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

  const total = subtotalCents;
  const needsPrescriptionLater = items.some((i) => i.config.use === "grau" && i.config.prescriptionMethod !== "digitar");

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const found = validate(form, delivery);
    setErrors(found);
    const first = Object.keys(found)[0];
    if (first) {
      document.getElementById(`f-${first}`)?.focus();
      return;
    }
    const message = orderMessage(items, total, delivery, payment, form.name.trim().split(/\s+/)[0]);
    clearCart();
    setDone({ message, total });
    window.scrollTo({ top: 0 });
  };

  const field = (key: keyof Form, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label className={styles.field} data-wide={props.size === 2}>
      <span>{label}</span>
      <input
        id={`f-${key}`}
        value={form[key]}
        aria-invalid={Boolean(errors[key])}
        aria-describedby={errors[key] ? `e-${key}` : undefined}
        onChange={(e) => set(key, key === "phone" ? maskPhone(e.target.value) : key === "cep" ? maskCep(e.target.value) : e.target.value)}
        {...props}
        size={undefined}
      />
      {errors[key] && (
        <small id={`e-${key}`} className={styles.error}>
          {errors[key]}
        </small>
      )}
    </label>
  );

  return (
    <div className="container section" style={{ paddingTop: "2rem" }}>
      <p className={styles.demo} role="note">
        Checkout de demonstração: nenhum pagamento é processado e nenhum dado sai do seu navegador.
      </p>
      <h1>Finalizar compra</h1>

      <form className={styles.grid} onSubmit={submit} noValidate>
        <div className={styles.steps}>
          <section className={styles.card} aria-labelledby="s1">
            <h2 id="s1">
              <span className={styles.num}>1</span> Seus dados
            </h2>
            <div className={styles.fields}>
              {field("name", "Nome completo", { autoComplete: "name", size: 2 })}
              {field("email", "E-mail", { type: "email", autoComplete: "email", inputMode: "email" })}
              {field("phone", "Celular com DDD", { type: "tel", autoComplete: "tel-national", inputMode: "tel", placeholder: "(11) 90000-0000" })}
            </div>
          </section>

          <section className={styles.card} aria-labelledby="s2">
            <h2 id="s2">
              <span className={styles.num}>2</span> Entrega
            </h2>
            <div className={styles.options}>
              <label className={styles.option} data-checked={delivery === "retirada"}>
                <input type="radio" name="delivery" checked={delivery === "retirada"} onChange={() => setDelivery("retirada")} />
                <span>
                  <strong>Retirar na loja</strong>
                  <small>
                    {store.address.street}, {store.address.district}. Ajuste da armação no rosto na retirada.
                  </small>
                </span>
                <em>Grátis</em>
              </label>
              <label className={styles.option} data-checked={delivery === "entrega"}>
                <input type="radio" name="delivery" checked={delivery === "entrega"} onChange={() => setDelivery("entrega")} />
                <span>
                  <strong>Receber em casa</strong>
                  <small>O cálculo automático do frete entra numa próxima etapa.</small>
                </span>
                <em>A combinar</em>
              </label>
            </div>
            {delivery === "entrega" && (
              <div className={styles.fields}>
                {field("cep", "CEP", { inputMode: "numeric", autoComplete: "postal-code", placeholder: "00000-000" })}
                {field("street", "Rua", { autoComplete: "address-line1", size: 2 })}
                {field("number", "Número", { inputMode: "numeric" })}
                {field("complement", "Complemento (opcional)", { autoComplete: "address-line2" })}
                {field("district", "Bairro")}
                {field("city", "Cidade", { autoComplete: "address-level2" })}
              </div>
            )}
          </section>

          <section className={styles.card} aria-labelledby="s3">
            <h2 id="s3">
              <span className={styles.num}>3</span> Pagamento
            </h2>
            <div className={styles.options}>
              <label className={styles.option} data-checked={payment === "pix"}>
                <input type="radio" name="payment" checked={payment === "pix"} onChange={() => setPayment("pix")} />
                <span>
                  <strong>Pix</strong>
                  <small>Aprovação na hora.</small>
                </span>
              </label>
              <label className={styles.option} data-checked={payment === "cartao"}>
                <input type="radio" name="payment" checked={payment === "cartao"} onChange={() => setPayment("cartao")} />
                <span>
                  <strong>Cartão de crédito</strong>
                  <small>Parcelamento confirmado pela equipe.</small>
                </span>
              </label>
            </div>
            <p className={styles.small}>
              O pagamento online (Pix e cartão) será ligado com um parceiro de pagamentos, primeiro em modo de testes. Por enquanto, a equipe
              combina o pagamento pelo WhatsApp.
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
            <span>{delivery === "retirada" ? "Grátis" : "A combinar"}</span>
          </div>
          <div className={`${styles.row} ${styles.total}`}>
            <span>Total</span>
            <span>{formatPrice(total)}</span>
          </div>
          {needsPrescriptionLater && (
            <p className={styles.small}>Depois do pedido, mande a foto da receita no WhatsApp ou leve na loja. A gente confere antes de fazer as lentes.</p>
          )}
          <button type="submit" className="btn btn-primary" style={{ width: "100%" }}>
            Finalizar pedido
          </button>
          <Link href="/carrinho" className={styles.back}>
            Voltar ao carrinho
          </Link>
        </aside>
      </form>
    </div>
  );
}
