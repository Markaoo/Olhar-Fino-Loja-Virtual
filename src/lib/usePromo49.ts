"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { promo49Open } from "./promo49";

/*
 * Relógio da oferta R$ 49 no navegador. Quem manda é o cookie do servidor
 * (/api/oferta); aqui guardamos uma cópia do fim (localStorage) só para mostrar
 * o preço e o cronômetro na hora, sem esperar a resposta. Cada carregamento
 * confere com o servidor e corrige a diferença entre os relógios.
 */
const KEY = "olharfino:oferta49";
type State = { endsAt: number | null; offset: number };
let state: State | null = null;
let synced = false;
const listeners = new Set<() => void>();
const EMPTY: State = { endsAt: null, offset: 0 };

function read(): State {
  if (state) return state;
  try {
    const saved = JSON.parse(window.localStorage.getItem(KEY) ?? "null") as State | null;
    state = saved && typeof saved.endsAt === "number" ? { endsAt: saved.endsAt, offset: Number(saved.offset) || 0 } : EMPTY;
  } catch {
    state = EMPTY;
  }
  return state;
}

function write(next: State) {
  state = next;
  try {
    if (next.endsAt === null) window.localStorage.removeItem(KEY);
    else window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* sem espaço: vale só nesta aba */
  }
  scheduleExpiry();
  listeners.forEach((fn) => fn());
}

// Conta as chamadas: uma resposta mais antiga (ex.: o GET que saiu antes do POST
// e chegou depois) não pode apagar o relógio que o POST acabou de começar.
let seq = 0;
let lastApplied = 0;
async function call(method: "GET" | "POST") {
  const mine = ++seq;
  try {
    const res = await fetch("/api/oferta", { method, cache: "no-store" });
    const data = (await res.json()) as { endsAt: number | null; now: number };
    synced = true;
    if (mine < lastApplied) return;
    lastApplied = mine;
    write({ endsAt: data.endsAt, offset: data.now - Date.now() });
  } catch {
    /* sem conexão: fica a cópia local */
  }
}

/** Começa o relógio (só na página da oferta). Não recomeça um que já existe. */
export const startPromo49 = () => call("POST");

/** Hora "do servidor" estimada no navegador. */
export const serverNow = () => Date.now() + read().offset;

function subscribe(fn: () => void) {
  listeners.add(fn);
  if (!synced) {
    synced = true;
    void call("GET");
  }
  scheduleExpiry();
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      state = null;
      scheduleExpiry();
      fn();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(fn);
    window.removeEventListener("storage", onStorage);
  };
}

// Avisa todo mundo quando a oferta acaba, para o carrinho voltar ao preço normal.
let expiryTimer = 0;
function scheduleExpiry() {
  window.clearTimeout(expiryTimer);
  const { endsAt } = read();
  if (endsAt === null) return;
  const left = endsAt - serverNow();
  if (left <= 0) return;
  expiryTimer = window.setTimeout(() => listeners.forEach((fn) => fn()), Math.min(left + 50, 2_147_483_647));
}

const isActive = () => promo49Open(read().endsAt, serverNow());
const endsAtSnapshot = () => read().endsAt;

/** A oferta está valendo agora para esta pessoa. */
export function usePromo49Active() {
  return useSyncExternalStore(subscribe, isActive, () => false);
}

/** Fim da oferta desta pessoa (ms) ou null se ela nunca entrou. */
export function usePromo49EndsAt() {
  return useSyncExternalStore(subscribe, endsAtSnapshot, () => null);
}

/** Milissegundos que faltam, atualizado a cada segundo; null antes de montar. */
export function usePromo49Left() {
  const endsAt = usePromo49EndsAt();
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    if (endsAt === null) {
      setLeft(null);
      return;
    }
    let id = 0;
    const tick = () => {
      const ms = Math.max(0, endsAt - serverNow());
      setLeft(ms);
      if (ms > 0) id = window.setTimeout(tick, ms % 1000 || 1000);
    };
    tick();
    return () => window.clearTimeout(id);
  }, [endsAt]);
  return left;
}

export const clock = (ms: number) => {
  const s = Math.ceil(ms / 1000);
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
};
