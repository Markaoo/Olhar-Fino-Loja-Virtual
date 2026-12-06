"use client";

import { useSyncExternalStore } from "react";
import { getProduct, type Product, type Variant } from "./catalog";
import { lensLines, lensTotal, type LensConfig } from "./lenses";

/*
 * Carrinho guardado no navegador (localStorage).
 * Guarda só o que o cliente escolheu: os preços são recalculados a partir do
 * catálogo a cada exibição e, no checkout real, de novo no servidor.
 */

export interface CartItem {
  id: string;
  slug: string;
  variantId: string;
  config: LensConfig;
}

export interface ResolvedItem extends CartItem {
  product: Product;
  variant: Variant;
  framePriceCents: number;
  lenses: { label: string; priceCents: number }[];
  totalCents: number;
}

const KEY = "olharfino:carrinho:v1";
const listeners = new Set<() => void>();
let cache: CartItem[] | null = null;
const EMPTY: CartItem[] = [];

function read(): CartItem[] {
  if (cache) return cache;
  try {
    const raw = window.localStorage.getItem(KEY);
    const parsed = raw ? (JSON.parse(raw) as CartItem[]) : [];
    cache = Array.isArray(parsed) ? parsed.filter((i) => i && typeof i.slug === "string" && getProduct(i.slug)) : [];
  } catch {
    cache = [];
  }
  return cache;
}

function write(items: CartItem[]) {
  cache = items;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(items));
  } catch {
    /* modo privado sem espaço: o carrinho vale só nesta aba */
  }
  listeners.forEach((fn) => fn());
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  const onStorage = (event: StorageEvent) => {
    if (event.key === KEY) {
      cache = null;
      fn();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(fn);
    window.removeEventListener("storage", onStorage);
  };
}

export function addToCart(item: Omit<CartItem, "id">): void {
  const id = typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : String(Date.now());
  write([...read(), { ...item, id }]);
}

export function removeFromCart(id: string): void {
  write(read().filter((item) => item.id !== id));
}

export function clearCart(): void {
  write([]);
}

export function resolveItem(item: CartItem): ResolvedItem | null {
  const product = getProduct(item.slug);
  if (!product) return null;
  const variant = product.variants.find((v) => v.id === item.variantId) ?? product.variants[0];
  const lenses = lensLines(item.config);
  return {
    ...item,
    product,
    variant,
    framePriceCents: product.priceCents,
    lenses,
    totalCents: product.priceCents + lensTotal(item.config),
  };
}

export function useCart() {
  const items = useSyncExternalStore(subscribe, read, () => EMPTY);
  const resolved = items.map(resolveItem).filter((i): i is ResolvedItem => i !== null);
  const subtotalCents = resolved.reduce((sum, i) => sum + i.totalCents, 0);
  return { items: resolved, subtotalCents };
}
