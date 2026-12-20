"use client";

import { useCallback, useSyncExternalStore } from "react";
import { findCoupon, type Coupon } from "./coupon";

/*
 * Cupom guardado na aba (sessionStorage "olharfino:cupom"). Chega pelo link do
 * anúncio (?cupom=DUPLA99, gravado por visitSource) ou pelo botão "Usar cupom"
 * da página do produto. O checkout lê o mesmo lugar e já entra com ele aplicado.
 */
const KEY = "olharfino:cupom";
const EVENT = "olharfino:cupom";

const read = () => {
  try {
    return sessionStorage.getItem(KEY) ?? "";
  } catch {
    return "";
  }
};

const subscribe = (fn: () => void) => {
  window.addEventListener(EVENT, fn);
  window.addEventListener("storage", fn);
  return () => {
    window.removeEventListener(EVENT, fn);
    window.removeEventListener("storage", fn);
  };
};

export function saveCoupon(code: string) {
  try {
    sessionStorage.setItem(KEY, code);
  } catch {
    /* ignora */
  }
  window.dispatchEvent(new Event(EVENT));
}

export function useSavedCoupon(): [Coupon | null, (code: string) => void] {
  const raw = useSyncExternalStore(subscribe, read, () => "");
  const save = useCallback((code: string) => saveCoupon(code), []);
  return [findCoupon(raw), save];
}
