"use client";

import { META_EVENT, sourceFrom, type FunnelEvent } from "./tracking-rules";

/*
 * Medição do site, no navegador.
 *
 * 1. Funil próprio, anônimo, sempre ligado: cada etapa vai para /api/t e fica no
 *    banco da loja (store.site_events). Sem cookies, sem dados pessoais.
 * 2. Pixel da Meta: carrega com NEXT_PUBLIC_META_PIXEL_ID para todo mundo. Desde 20/12/2026
 *    (decisão do dono) não há aviso de cookies; quem clicou em "Recusar" no aviso antigo
 *    continua fora (a escolha "nao" segue guardada no navegador).
 * 3. API de Conversões (servidor): os eventos da Meta vão junto no /api/t, com um id
 *    que o pixel repete (a Meta não conta em dobro). Mesma regra do pixel.
 */

declare global {
  interface Window {
    fbq?: ((...args: unknown[]) => void) & { callMethod?: unknown; queue?: unknown[]; loaded?: boolean; version?: string; push?: unknown };
    _fbq?: unknown;
  }
}

export const PIXEL_ID = process.env.NEXT_PUBLIC_META_PIXEL_ID ?? "";
const CONSENT_KEY = "olharfino:cookies:v1";
const SESSION_KEY = "olharfino:sessao";
const SOURCE_KEY = "olharfino:origem";
const FBC_KEY = "olharfino:fbc";
const FBP_KEY = "olharfino:fbp";
const FBP_MAX_AGE = 90 * 24 * 60 * 60; // mesmo prazo do cookie do pixel

const readCookie = (name: string) =>
  document.cookie.split("; ").find((c) => c.startsWith(`${name}=`))?.split("=")[1];

/**
 * Identificação do navegador no formato da Meta (fb.1.<ms>.<aleatório>), igual à do _fbp.
 * Sem ela, a primeira visita (antes do pixel carregar, ou sem resposta no aviso de cookies)
 * ia para a API de Conversões sem fbp, e a Meta reclamava de "baixa cobertura de fbp".
 * Fica no localStorage até o pixel carregar; aí vira o cookie _fbp e o pixel usa a mesma.
 */
function browserId(): string | undefined {
  const cookie = readCookie("_fbp");
  if (cookie) return cookie;
  try {
    let id = localStorage.getItem(FBP_KEY);
    if (!id || !/^fb\.1\.\d+\.\d+$/.test(id)) {
      const n = crypto.getRandomValues(new Uint32Array(1))[0] % 9_000_000_000 + 1_000_000_000;
      localStorage.setItem(FBP_KEY, (id = `fb.1.${Date.now()}.${n}`));
    }
    return id;
  } catch {
    return undefined;
  }
}

/** Antes do pixel iniciar: grava a identificação já usada no servidor como _fbp (o pixel reaproveita). */
function seedFbpCookie() {
  if (readCookie("_fbp")) return;
  const id = browserId();
  if (!id) return;
  const host = location.hostname;
  const domain = host.endsWith("oticasolharfino.com.br") ? "; domain=.oticasolharfino.com.br" : "";
  document.cookie = `_fbp=${id}; max-age=${FBP_MAX_AGE}; path=/${domain}; SameSite=Lax${location.protocol === "https:" ? "; Secure" : ""}`;
}

type Source = { source?: string; medium?: string; campaign?: string; content?: string };

function randomId(len = 20) {
  const bytes = crypto.getRandomValues(new Uint8Array(len));
  return Array.from(bytes, (b) => "abcdefghijklmnopqrstuvwxyz0123456789"[b % 36]).join("");
}

export function sessionId(): string {
  try {
    let id = sessionStorage.getItem(SESSION_KEY);
    if (!id) sessionStorage.setItem(SESSION_KEY, (id = randomId()));
    return id;
  } catch {
    return "semsessao00";
  }
}

/** Guarda a origem da visita no começo da sessão (primeiro clique vale para a sessão toda). */
export function visitSource(): Source {
  try {
    // Cupom no link do anúncio (?cupom=...), em qualquer página: o checkout aplica depois.
    const q = new URLSearchParams(location.search);
    const cupom = q.get("cupom");
    if (cupom) {
      sessionStorage.setItem("olharfino:cupom", cupom.slice(0, 30));
      window.dispatchEvent(new Event("olharfino:cupom")); // a página do produto mostra "Cupom ativado"
    }
    // Clique no anúncio: a Meta usa o fbclid para ligar a visita ao anúncio (formato do _fbc).
    const fbclid = q.get("fbclid");
    if (fbclid && /^[\w-]{10,300}$/.test(fbclid) && !sessionStorage.getItem(FBC_KEY)?.endsWith(`.${fbclid}`))
      sessionStorage.setItem(FBC_KEY, `fb.1.${Date.now()}.${fbclid}`);
  } catch {
    /* ignora */
  }
  try {
    const saved = sessionStorage.getItem(SOURCE_KEY);
    if (saved) return JSON.parse(saved) as Source;
    const found = sourceFrom(location.search, document.referrer, location.hostname) ?? {};
    sessionStorage.setItem(SOURCE_KEY, JSON.stringify(found));
    return found;
  } catch {
    return {};
  }
}

const device = () => (matchMedia("(max-width: 820px), (pointer: coarse)").matches ? "celular" : "computador");

export type Consent = "sim" | "nao" | null;
export function readConsent(): Consent {
  try {
    const v = localStorage.getItem(CONSENT_KEY);
    return v === "sim" || v === "nao" ? v : null;
  } catch {
    return null;
  }
}
export function saveConsent(value: "sim" | "nao") {
  try {
    localStorage.setItem(CONSENT_KEY, value);
    if (value === "nao") localStorage.removeItem(FBP_KEY);
  } catch {
    /* sem armazenamento: vale só nesta página */
  }
  window.dispatchEvent(new Event("olharfino:consent"));
}

/** Carrega o pixel (uma vez). Não chamar para quem recusou ("nao"). */
export function loadPixel() {
  if (!PIXEL_ID || window.fbq) return;
  seedFbpCookie();
  /* Código oficial do pixel da Meta, reescrito sem eval. */
  const fbq = function (...args: unknown[]) {
    const self = fbq as unknown as { callMethod?: (...a: unknown[]) => void; queue: unknown[] };
    if (self.callMethod) self.callMethod(...args);
    else self.queue.push(args);
  } as NonNullable<Window["fbq"]>;
  fbq.push = fbq;
  fbq.loaded = true;
  fbq.version = "2.0";
  fbq.queue = [];
  window.fbq = fbq;
  window._fbq = fbq;
  const script = document.createElement("script");
  script.async = true;
  script.src = "https://connect.facebook.net/en_US/fbevents.js";
  document.head.appendChild(script);
  fbq("init", PIXEL_ID);
  // O PageView sai pelo track("page_view"), com o mesmo id do servidor.
}

export interface TrackExtra {
  product?: string;
  /** Valor em centavos. */
  value?: number;
  /** Dados extras só para o pixel (content_ids, num_items...). */
  pixel?: Record<string, unknown>;
  /** Id do evento, para casar navegador e servidor. */
  eventId?: string;
  /** Página do evento, quando não é a atual (ex.: tempo da página que acabou de ser deixada). */
  path?: string;
}

/** Registra uma etapa do funil (e na Meta: servidor, e pixel se a pessoa aceitou). */
export function track(event: FunnelEvent, extra: TrackExtra = {}) {
  if (typeof window === "undefined") return;
  const src = visitSource();
  const meta = META_EVENT[event];
  const consent = readConsent();
  const eventId = extra.eventId ?? `${event}-${randomId(16)}`;
  const body = JSON.stringify({
    session: sessionId(),
    event,
    path: extra.path ?? location.pathname,
    product: extra.product,
    value: extra.value,
    device: device(),
    ...src,
    ...(meta && consent !== "nao"
      ? {
          meta: {
            id: eventId,
            url: `${location.origin}${extra.path ?? location.pathname}`,
            numItems: typeof extra.pixel?.num_items === "number" ? extra.pixel.num_items : undefined,
            ...metaCookies(),
          },
        }
      : {}),
  });
  try {
    const sent = navigator.sendBeacon?.("/api/t", new Blob([body], { type: "application/json" }));
    if (!sent) void fetch("/api/t", { method: "POST", headers: { "Content-Type": "application/json" }, body, keepalive: true }).catch(() => {});
  } catch {
    /* medição nunca atrapalha a compra */
  }
  if (meta && window.fbq && consent !== "nao") {
    const data: Record<string, unknown> = { ...extra.pixel };
    if (extra.value !== undefined) Object.assign(data, { value: extra.value / 100, currency: "BRL" });
    if (extra.product) Object.assign(data, { content_ids: [extra.product], content_type: "product" });
    window.fbq(meta.custom ? "trackCustom" : "track", meta.name, data, { eventID: eventId });
  }
}

/** Só uma vez por chave (ex.: a compra de um pedido), mesmo se a página recarregar. */
export function trackOnce(key: string, event: FunnelEvent, extra: TrackExtra = {}) {
  try {
    const k = `olharfino:evento:${key}`;
    if (localStorage.getItem(k)) return;
    localStorage.setItem(k, String(Date.now()));
  } catch {
    /* sem armazenamento: registra assim mesmo */
  }
  track(event, extra);
}

/**
 * Identificadores da Meta para a API de Conversões ligar o evento ao anúncio.
 * fbp: o cookie _fbp do pixel ou, antes dele, a identificação do browserId().
 * fbc: o cookie _fbc ou o fbclid do link do anúncio guardado na aba.
 * Quem recusou não manda nada (e não ganha identificação).
 */
export function metaCookies(): { fbp?: string; fbc?: string; meta?: true } {
  if (readConsent() === "nao") return {};
  let fbc = readCookie("_fbc");
  try {
    fbc ??= sessionStorage.getItem(FBC_KEY) ?? undefined;
  } catch {
    /* sem armazenamento */
  }
  // meta: true = não recusou (o /api/lead usa para mandar o Lead à Meta).
  return { fbp: browserId(), fbc, meta: true };
}
