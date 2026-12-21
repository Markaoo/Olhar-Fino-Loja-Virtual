"use client";

import { useSyncExternalStore } from "react";
import { useFramePromoActive } from "./useFramePromoActive";
import { useCatalog } from "@/components/CatalogProvider";
import { applyFramePromo, resolveItem, type CartItem, type ResolvedItem } from "./pricing";
import { track } from "./analytics";
import { applyPromo49 } from "./promo49";
import { usePromo49Active } from "./usePromo49";

export type { CartItem, ResolvedItem } from "./pricing";

/*
 * Carrinho guardado no navegador (localStorage).
 * Guarda só o que o cliente escolheu: os preços são recalculados a partir do
 * catálogo a cada exibição e, no checkout, de novo no servidor (src/lib/pricing.ts).
 */

const KEY = "olharfino:carrinho:v1";
const listeners = new Set<() => void>();
let cache: CartItem[] | null = null;
const EMPTY: CartItem[] = [];

function read(): CartItem[] {
  if (cache) return cache;
  try {
    const raw = window.localStorage.getItem(KEY);
    const parsed = raw ? (JSON.parse(raw) as CartItem[]) : [];
    // Produto que saiu do catálogo é ignorado na exibição (resolveItem devolve null).
    cache = Array.isArray(parsed) ? parsed.filter((i) => i && typeof i.slug === "string") : [];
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
  write([...read().filter((i) => i.slug !== item.slug || i.variantId !== item.variantId), { ...item, id }]);
  track("add_to_cart", { product: item.slug });
}

export function removeFromCart(id: string): void {
  write(read().filter((item) => item.id !== id));
}

export function clearCart(): void {
  write([]);
}

export function useCart() {
  const items = useSyncExternalStore(subscribe, read, () => EMPTY);
  const catalog = useCatalog();
  const promoActive = useFramePromoActive();
  const promo49 = usePromo49Active();
  const regular = applyPromo49(items.map((item) => resolveItem(item, catalog)).filter((i): i is ResolvedItem => i !== null), promo49);
  const resolved = promoActive ? applyFramePromo(regular) : regular;
  const subtotalCents = resolved.reduce((sum, i) => sum + i.totalCents, 0);
  return { items: resolved, subtotalCents };
}
