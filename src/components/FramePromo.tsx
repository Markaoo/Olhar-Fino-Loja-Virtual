"use client";

import Link from "next/link";
import { unavailable } from "@/lib/catalog";
import type { ResolvedItem } from "@/lib/cart";
import { formatPrice } from "@/lib/format";
import { FRAME_PROMO, TEST_PRODUCT_SLUG, inFramePromo } from "@/lib/pricing";
import { PROMO49, promo49Product } from "@/lib/promo49";
import { clock, usePromo49Active, usePromo49Left } from "@/lib/usePromo49";
import { useCatalog } from "./CatalogProvider";
import { ProductPhoto } from "./ProductPhoto";
import { PromoTimer } from "./PromoCountdown";
import styles from "./FramePromo.module.css";

/*
 * Aviso da promoção "armação por R$ 99 na compra de duas" no fechamento da venda.
 * Com uma armação da promoção no carrinho, oferece a segunda; com duas ou mais,
 * mostra quanto o cliente economizou. O desconto em si é calculado em pricing.ts.
 * No checkout, `show` separa o aviso de desconto (no topo) do convite para a
 * segunda armação (depois do botão de pagar), para não empurrar o formulário.
 */
export function FramePromo({ items, picker = true, show }: { items: ResolvedItem[]; picker?: boolean; show?: "applied" | "offer" }) {
  const catalog = useCatalog();
  const promo49Active = usePromo49Active();
  const promo49Left = usePromo49Left();
  const eligible = items.filter((i) => !i.promo49 && inFramePromo(i.product));
  const saved = eligible.reduce((sum, i) => sum + (i.frameListCents ? i.frameListCents - i.framePriceCents : 0), 0);
  const promo = formatPrice(FRAME_PROMO.promoCents);

  // Oferta R$ 49 (20/12/2026): relógio de 20 minutos e aviso das armações que precisam de lente de grau.
  const inOffer = items.filter((i) => i.promo49);
  const offerNeedsLens = promo49Active ? items.filter((i) => !i.promo49 && promo49Product(i.product)) : [];
  if (promo49Active && (inOffer.length || offerNeedsLens.length)) {
    if (show === "offer") return null;
    const savedOffer = inOffer.reduce((sum, i) => sum + (i.frameListCents ?? i.framePriceCents) - i.framePriceCents, 0);
    return (
      <div className={styles.box} data-state="applied" role="status">
        <span className={styles.icon} aria-hidden="true">⏱</span>
        <p>
          {inOffer.length > 0 && (
            <>
              <strong>Oferta aplicada:</strong> {inOffer.length === 1 ? "armação" : `${inOffer.length} armações`} por {formatPrice(PROMO49.frameCents)}. Você economiza{" "}
              {formatPrice(savedOffer)}.{" "}
            </>
          )}
          {offerNeedsLens.length > 0 && (
            <>O preço de {formatPrice(PROMO49.frameCents)} vale com lente de grau: {offerNeedsLens.map((i) => i.product.name).join(", ")} está com outra lente. </>
          )}
          <span className={styles.timerApplied}>
            Termine a compra em <strong>{promo49Left === null ? "--:--" : clock(promo49Left)}</strong> para garantir o preço.
          </span>
        </p>
      </div>
    );
  }

  if (saved > 0) {
    if (show === "offer") return null;
    return (
      <div className={styles.box} data-state="applied" role="status">
        <span className={styles.icon} aria-hidden="true">✓</span>
        <p>
          <strong>Promoção aplicada:</strong> {eligible.length} armações por {promo} cada. Você economizou {formatPrice(saved)}.{" "}
          <PromoTimer className={styles.timerApplied} />
        </p>
      </div>
    );
  }
  if (show === "applied" || eligible.length !== 1) return null;

  const inCart = new Set(items.map((i) => i.product.slug));
  const options = catalog
    .filter((p) => inFramePromo(p) && !inCart.has(p.slug) && !p.variants.every(unavailable) && p.slug !== TEST_PRODUCT_SLUG)
    .slice(0, 8);
  const economy = formatPrice((FRAME_PROMO.listCents - FRAME_PROMO.promoCents) * FRAME_PROMO.minFrames);

  return (
    <section className={styles.box} data-state="offer" aria-labelledby="promo-segunda">
      <div className={styles.head}>
        <span className={styles.tagRow}>
          <span className={styles.tag}>Promoção</span>
          <PromoTimer className={styles.timer} />
        </span>
        <h2 id="promo-segunda" className={styles.title}>
          Leve a segunda armação: as duas saem por {promo} cada
        </h2>
        <p className={styles.text}>
          Com duas armações de {formatPrice(FRAME_PROMO.listCents)} no pedido, cada uma sai por {promo}. Você economiza {economy}. Escolha a
          segunda e monte as lentes dela normalmente.
        </p>
      </div>
      {picker && options.length > 0 && (
        <ul className={styles.options}>
          {options.map((p) => (
            <li key={p.slug}>
              <Link href={`/produto/${p.slug}`} className={styles.option}>
                <span className={styles.thumb}>
                  <ProductPhoto src={p.variants[0].images[0]} alt="" shape={p.shape} color={p.variants[0].swatch} sizes="140px" />
                </span>
                <span className={styles.name}>{p.name}</span>
                <span className={styles.price}>
                  <s>{formatPrice(p.priceCents)}</s> {promo}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <Link href="/catalogo" className={`btn btn-outline ${styles.more}`}>
        Escolher a segunda armação
      </Link>
    </section>
  );
}
