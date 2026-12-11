"use client";

import type { Delivery, PaymentMethod, PaymentStatus } from "./checkout";

/*
 * Resumo do pedido guardado no navegador do cliente, para a página /pedido/[ref].
 * Enquanto não há banco de pedidos, é daqui que sai a confirmação e a mensagem
 * do WhatsApp (com a receita digitada, que não vai para o servidor nem para o Mercado Pago).
 * Pedidos com mais de 30 dias são apagados sozinhos.
 */

export interface OrderSnapshot {
  ref: string;
  createdAt: number;
  mode: "demo" | "live";
  payment: PaymentMethod;
  delivery: Delivery;
  /** Endereço em uma linha, só quando é entrega. Fica no navegador do cliente. */
  address?: string;
  firstName: string;
  totalCents: number;
  items: { name: string; color: string; image?: string; lines: string[]; totalCents: number; prescription?: string }[];
  needsPrescription: boolean;
  photoAttached?: boolean;
  productionDays: [number, number] | null;
  orderId?: string;
  pix?: { qrCode: string | null; qrCodeBase64: string | null; ticketUrl: string | null };
  status: PaymentStatus;
}

const PREFIX = "olharfino:pedido:";
const MAX_AGE = 30 * 24 * 60 * 60 * 1000;

export function saveOrder(order: OrderSnapshot): void {
  try {
    window.localStorage.setItem(PREFIX + order.ref, JSON.stringify(order));
  } catch {
    /* sem espaço: a página do pedido mostra só o número */
  }
}

export function loadOrder(ref: string): OrderSnapshot | null {
  try {
    const raw = window.localStorage.getItem(PREFIX + ref);
    return raw ? (JSON.parse(raw) as OrderSnapshot) : null;
  } catch {
    return null;
  }
}

export function updateOrder(ref: string, patch: Partial<OrderSnapshot>): OrderSnapshot | null {
  const current = loadOrder(ref);
  if (!current) return null;
  const next = { ...current, ...patch };
  saveOrder(next);
  return next;
}

export function pruneOrders(): void {
  try {
    const now = Date.now();
    for (let i = window.localStorage.length - 1; i >= 0; i--) {
      const key = window.localStorage.key(i);
      if (!key?.startsWith(PREFIX)) continue;
      const order = JSON.parse(window.localStorage.getItem(key) ?? "null") as OrderSnapshot | null;
      if (!order || now - order.createdAt > MAX_AGE) window.localStorage.removeItem(key);
    }
  } catch {
    /* ignora */
  }
}
