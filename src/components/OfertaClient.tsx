"use client";

import Link from "next/link";
import { useEffect } from "react";
import type { Product } from "@/lib/catalog";
import { formatPrice } from "@/lib/format";
import { PROMO49 } from "@/lib/promo49";
import { prescriptionLenses } from "@/lib/lenses";
import { clock, startPromo49, usePromo49EndsAt, usePromo49Left } from "@/lib/usePromo49";
import { ProductCard } from "./ProductCard";
import styles from "./OfertaClient.module.css";

const lensFrom = Math.min(...prescriptionLenses.map((l) => l.priceCents));

/*
 * Vitrine da oferta R$ 49 com o cronômetro de 20 minutos da pessoa. Quando o
 * tempo acaba, a página diz isso com clareza e as armações voltam ao preço normal.
 */
export function OfertaClient({ products }: { products: Product[] }) {
  useEffect(() => {
    void startPromo49();
  }, []);
  const endsAt = usePromo49EndsAt();
  const left = usePromo49Left();
  const over = left !== null && left <= 0;
  const urgent = left !== null && left > 0 && left < 5 * 60_000;

  return (
    <>
      <div className={`tema-fixo ${styles.bar}`} data-over={over} data-urgent={urgent} role="timer" aria-live="off">
        {over ? (
          <span>O seu tempo para a oferta acabou.</span>
        ) : (
          <span>
            Sua oferta termina em <strong className={styles.clock}>{left === null || endsAt === null ? "--:--" : clock(left)}</strong>
          </span>
        )}
      </div>

      <div className="container section" style={{ paddingTop: "1.25rem" }}>
        <header className={styles.head}>
          <span className={styles.tag}>Oferta por tempo limitado</span>
          <h1 className={styles.title}>
            Armações de grau por <em>{formatPrice(PROMO49.frameCents).replace(/,00$/, "")}</em>
          </h1>
          <p className={styles.sub}>
            <s>{formatPrice(PROMO49.listCents)}</s> por <strong>{formatPrice(PROMO49.frameCents)}</strong> cada armação, na compra do óculos de grau
            (armação + lente de grau a partir de {formatPrice(lensFrom)}).
          </p>
          <ul className={styles.perks}>
            <li>Frete grátis para todo o Brasil</li>
            <li>Até 12x no cartão ou Pix</li>
            <li>Lentes montadas pela nossa ótica</li>
          </ul>
          {over ? (
            <p className={styles.overText}>
              Os 20 minutos da oferta já passaram e as armações voltaram ao preço normal.{" "}
              <Link href="/catalogo">Ver todas as armações</Link>
            </p>
          ) : (
            <p className={styles.howto}>
              Você tem <strong>{PROMO49.minutes} minutos</strong> para escolher, montar as lentes e finalizar a compra. Depois disso o preço volta ao
              normal.
            </p>
          )}
        </header>

        <div className="product-grid">
          {products.map((p, i) => (
            <ProductCard key={p.slug} product={p} priority={i < 4} offerCents={over ? undefined : PROMO49.frameCents} />
          ))}
        </div>
        {products.length === 0 && <p className="muted">As armações da oferta esgotaram. <Link href="/catalogo">Veja o catálogo</Link>.</p>}
      </div>
    </>
  );
}
