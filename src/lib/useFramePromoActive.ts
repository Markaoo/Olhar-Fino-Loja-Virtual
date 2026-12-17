"use client";

import { useSyncExternalStore } from "react";
import { FRAME_PROMO_END, framePromoActive } from "./pricing";

// Atualiza o produto e os totais do carrinho no vencimento sem renderizar a cada segundo.
function subscribe(notify: () => void) {
  let timer: number;
  function schedule() {
    const remaining = FRAME_PROMO_END - Date.now();
    if (remaining <= 0) return notify();
    timer = window.setTimeout(schedule, Math.min(remaining, 2_147_483_647));
  }
  if (framePromoActive()) schedule();
  return () => window.clearTimeout(timer);
}

export function useFramePromoActive(initiallyActive = false) {
  return useSyncExternalStore(subscribe, framePromoActive, () => initiallyActive);
}
