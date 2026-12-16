"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { formatPrice } from "@/lib/format";
import { FRAME_PROMO, FRAME_PROMO_END, framePromoActive } from "@/lib/pricing";
import styles from "./PromoCountdown.module.css";

/*
 * Promoção "armações por R$ 99 comprando duas" com relógio até o fim real dela
 * (FRAME_PROMO.endsAt em pricing.ts). O relógio não recomeça: quando zera, a
 * faixa some e a promoção deixa de valer no carrinho e no checkout.
 * No servidor o relógio sai com traços; os números entram depois de carregar,
 * para não dar diferença entre o HTML do servidor e o do navegador.
 */

const END_LABEL = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "America/Sao_Paulo",
  day: "2-digit",
  month: "2-digit",
}).format(new Date(FRAME_PROMO_END));
const END_TIME = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "America/Sao_Paulo",
  hour: "2-digit",
  minute: "2-digit",
})
  .format(new Date(FRAME_PROMO_END))
  .replace(":", "h");

/** Até quando vale, em texto: "31/12, às 23h59". */
export const promoEndText = `${END_LABEL}, às ${END_TIME}`;

function parts(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return { d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60), s: s % 60 };
}
const two = (n: number) => String(n).padStart(2, "0");

/** Relógio que bate a cada segundo; null antes de montar no navegador. */
function useNow() {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);
  return now;
}

/** Contador compacto ("15d 04h 12m 33s"), para usar dentro de outros avisos. */
export function PromoTimer({ className }: { className?: string }) {
  const now = useNow();
  if (now !== null && !framePromoActive(now)) return null;
  const t = now === null ? null : parts(FRAME_PROMO_END - now);
  return (
    <span className={className} role="timer" aria-live="off">
      Termina em{" "}
      <strong className={styles.inlineClock}>
        {t ? `${t.d > 0 ? `${t.d}d ` : ""}${two(t.h)}h ${two(t.m)}m ${two(t.s)}s` : "--"}
      </strong>
      <span className="visually-hidden"> (vale até {promoEndText})</span>
    </span>
  );
}

/** Faixa da promoção com relógio grande, para a home e o catálogo. */
export function PromoCountdown({ variant = "band" }: { variant?: "band" | "slim" }) {
  const now = useNow();
  if (!framePromoActive(now ?? Date.now())) return null;
  const t = now === null ? null : parts(FRAME_PROMO_END - now);
  const units: [string, string][] = [
    ["dias", t ? String(t.d) : "--"],
    ["horas", t ? two(t.h) : "--"],
    ["min", t ? two(t.m) : "--"],
    ["seg", t ? two(t.s) : "--"],
  ];
  const promo = formatPrice(FRAME_PROMO.promoCents);

  return (
    <section className={`tema-fixo ${styles.band}`} data-variant={variant} aria-labelledby={`promo-${variant}`}>
      <div className={`container ${styles.inner}`}>
        <div className={styles.copy}>
          <span className={styles.tag}>Promoção de fim de ano</span>
          <h2 id={`promo-${variant}`} className={styles.title}>
            Armações por <em>{promo}</em> comprando duas
          </h2>
          <p className={styles.note}>
            Nas armações de {formatPrice(FRAME_PROMO.listCents)}: levando duas, cada uma sai por {promo}. Vale até {promoEndText}.
          </p>
        </div>

        <div className={styles.clockWrap}>
          <span className={styles.clockLabel} id={`promo-${variant}-relogio`}>
            Termina em
          </span>
          <div className={styles.clock} role="timer" aria-live="off" aria-labelledby={`promo-${variant}-relogio`}>
            {units.map(([label, value]) => (
              <span key={label} className={styles.unit}>
                <span className={styles.value}>{value}</span>
                <span className={styles.unitLabel}>{label}</span>
              </span>
            ))}
          </div>
        </div>

        <Link href="/catalogo" className={`btn ${styles.cta}`}>
          Escolher as armações
        </Link>
      </div>
    </section>
  );
}
