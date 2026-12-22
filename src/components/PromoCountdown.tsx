"use client";

import Image from "next/image";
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

const price = (cents: number) => formatPrice(cents).replace(/,00$/, "");
const { listCents, promoCents, minFrames } = FRAME_PROMO;
const total = minFrames * promoCents;
const original = minFrames * listCents;

function parts(ms: number) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return { d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60), s: s % 60 };
}
const two = (n: number) => String(n).padStart(2, "0");

/** Relógio que bate a cada segundo; null antes de montar no navegador. */
function useNow() {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    let id: number;
    function tick() {
      const now = Date.now();
      setNow(now);
      if (framePromoActive(now)) id = window.setTimeout(tick, Math.min(1000, FRAME_PROMO_END - now));
    }
    tick();
    return () => window.clearTimeout(id);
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
    </span>
  );
}

/** Faixa da promoção com relógio grande, para a home e o catálogo. */
export function PromoCountdown({ variant = "band" }: { variant?: "band" | "slim" }) {
  const now = useNow();
  if (now !== null && !framePromoActive(now)) return null;
  const t = now === null ? null : parts(FRAME_PROMO_END - now);
  const units: [string, string][] = [
    ["dias", t ? String(t.d) : "--"],
    ["horas", t ? two(t.h) : "--"],
    ["min", t ? two(t.m) : "--"],
    ["seg", t ? two(t.s) : "--"],
  ];

  return (
    <section className={`tema-fixo ${styles.band}`} data-variant={variant} aria-labelledby={`promo-${variant}`}>
      <div className={`container ${styles.inner}`}>
        <div className={styles.pair} aria-hidden="true">
          <Image src="/provador/armacoes/barao-gatinho-preto.webp" alt="" width={900} height={334} unoptimized />
          <Image src="/provador/armacoes/canela-oval-tartaruga.webp" alt="" width={900} height={266} unoptimized />
        </div>
        <div className={styles.copy}>
          <span className={styles.tag}>Especial de fim de ano</span>
          <h2 id={`promo-${variant}`} className={styles.title}>
            Levando {minFrames} armações, <em>{price(promoCents)} <span>cada</span></em>
          </h2>
          <p className={styles.savings}>
            <s>{price(original)}</s> Economize {price(original - total)}
          </p>
          <p className={styles.note}>
            Total de {price(total)} pelas duas, nas armações de {price(listCents)}. <span>Lentes à parte.</span>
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

        <Link href={variant === "slim" ? "#armacoes" : "/catalogo#armacoes"} className={`btn ${styles.cta}`}>
          Escolher as armações
        </Link>
      </div>
    </section>
  );
}
