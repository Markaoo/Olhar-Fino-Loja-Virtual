import type { LensConfig } from "./lenses";

/*
 * Tipos e validações do checkout, usados no navegador e no servidor.
 * Sem "use client": a rota /api/checkout importa daqui.
 */

/** "retirada" ficou só para pedidos antigos: desde 07/12/2026 todo pedido é entregue em casa. */
export type Delivery = "retirada" | "entrega";
export type PaymentMethod = "pix" | "cartao";

export interface CustomerForm {
  name: string;
  email: string;
  phone: string;
  /** Exigido na declaração de conteúdo da etiqueta de envio. Vai só para o banco da loja. */
  cpf: string;
  cep: string;
  street: string;
  number: string;
  complement: string;
  district: string;
  city: string;
  state: string;
}

export const emptyCustomer: CustomerForm = {
  name: "",
  email: "",
  phone: "",
  cpf: "",
  cep: "",
  street: "",
  number: "",
  complement: "",
  district: "",
  city: "",
  state: "",
};

/** O que o navegador manda para /api/checkout. Sem receita e sem preço. */
export interface CheckoutRequest {
  prescriptionPhoto?: string;
  items: { slug: string; variantId: string; config: Omit<LensConfig, "prescription"> }[];
  customer: CustomerForm;
  delivery: Delivery;
  payment: PaymentMethod;
  /** Cupom digitado (ex.: PRIMEIRACOMPRA). O desconto é calculado no servidor. */
  coupon?: string;
}

export type CheckoutResponse =
  | { ok: true; ref: string; mode: "demo"; payment: PaymentMethod; totalCents: number }
  | {
      ok: true;
      ref: string;
      mode: "live";
      payment: "pix";
      totalCents: number;
      orderId: string;
      pix: { qrCode: string | null; qrCodeBase64: string | null; ticketUrl: string | null };
    }
  | { ok: true; ref: string; mode: "live"; payment: "cartao"; totalCents: number; redirectUrl: string }
  | { ok: false; error: string; fields?: Partial<Record<keyof CustomerForm, string>>; couponError?: string };

export type PaymentStatus = "pendente" | "aprovado" | "recusado" | "expirado";

export const onlyDigits = (s: string) => s.replace(/\D/g, "");

export function maskPhone(raw: string) {
  const d = onlyDigits(raw).slice(0, 11);
  if (d.length <= 2) return d;
  if (d.length <= 7) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, d.length - 4)}-${d.slice(-4)}`;
}

/** Confere os dígitos verificadores do CPF. */
export function validCpf(raw: string) {
  const d = onlyDigits(raw);
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
  const check = (len: number) => {
    let sum = 0;
    for (let i = 0; i < len; i++) sum += Number(d[i]) * (len + 1 - i);
    const r = (sum * 10) % 11;
    return r === 10 ? 0 : r;
  };
  return check(9) === Number(d[9]) && check(10) === Number(d[10]);
}

export function maskCpf(raw: string) {
  const d = onlyDigits(raw).slice(0, 11);
  return d.replace(/^(\d{3})(\d)/, "$1.$2").replace(/^(\d{3})\.(\d{3})(\d)/, "$1.$2.$3").replace(/\.(\d{3})(\d{1,2})$/, ".$1-$2");
}

export function maskCep(raw: string) {
  const d = onlyDigits(raw).slice(0, 8);
  return d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d;
}

const MAX = 120;

export function validateCustomer(form: CustomerForm, delivery: Delivery): Partial<Record<keyof CustomerForm, string>> {
  const e: Partial<Record<keyof CustomerForm, string>> = {};
  // Na ordem do formulário (celular primeiro), para o foco ir ao primeiro campo com erro.
  const phone = onlyDigits(form.phone);
  if (phone.length < 10 || phone.length > 11) e.phone = "Informe o celular com DDD.";
  const tooLong = Object.values(form).some((v) => typeof v !== "string" || v.length > MAX);
  if (tooLong) e.name = "Algum campo ficou grande demais.";
  if (form.name.trim().split(/\s+/).length < 2) e.name = "Informe nome e sobrenome.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) e.email = "Informe um e-mail válido.";
  if (delivery === "entrega") {
    if (!validCpf(form.cpf ?? "")) e.cpf = "Confira o CPF (11 números).";
    if (onlyDigits(form.cep).length !== 8) e.cep = "CEP com 8 números.";
    if (!form.street.trim()) e.street = "Informe a rua.";
    if (!form.number.trim()) e.number = "Informe o número.";
    if (!form.district.trim()) e.district = "Informe o bairro.";
    if (!form.city.trim()) e.city = "Informe a cidade.";
    if (!/^[A-Za-z]{2}$/.test(form.state.trim())) e.state = "UF com 2 letras.";
  }
  return e;
}

export function splitName(full: string): { first: string; last: string } {
  const parts = full.trim().split(/\s+/);
  return { first: parts[0] ?? "", last: parts.slice(1).join(" ") };
}
