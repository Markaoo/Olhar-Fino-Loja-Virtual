"use client";

import Link from "next/link";
import { unavailable } from "@/lib/catalog";
import type { ResolvedItem } from "@/lib/cart";
import { formatPrice } from "@/lib/format";
import { FRAME_PROMO, TEST_PRODUCT_SLUG, inFramePromo } from "@/lib/pricing";
import { PAIR_COUPON, pairEligible } from "@/lib/coupon";
import { useCatalog } from "./CatalogProvider";
import { ProductPhoto } from "./ProductPhoto";
import { PromoTimer } from "./PromoCountdown";
import styles from "./FramePromo.module.css";

/*
 * Aviso da promoção "armação por R$ 99 na compra de duas" no fechamento da venda.
 * Com uma armação da promoção no carrinho, oferece a segunda; com duas ou mais,
 * mostra quanto o cliente economizou. O desconto em si é calculado em pricing.ts.
 */
export function FramePromo({ items, picker = true }: { items: ResolvedItem[]; picker?: boolean }) {
  const catalog = useCatalog();
  const eligible = items.filter((i) => inFramePromo(i.product));
  const saved = eligible.reduce((sum, i) => sum + (i.frameListCents ? i.frameListCents - i.framePriceCents : 0), 0);
  const promo = formatPrice(FRAME_PROMO.promoCents);
  // DUPLA99 (20/12/2026): com óculos de grau no carrinho, a oferta é a do cupom.
  const pairCount = items.filter(pairEligible).length;
  const pairPrice = formatPrice(PAIR_COUPON.frameCents * 2);

  if (pairCount >= PAIR_COUPON.minItems) {
    return (
      <div className={styles.box} data-state="applied" role="status">
        <span className={styles.icon} aria-hidden="true">✓</span>
        <p>
          <strong>Cupom {PAIR_COUPON.code}:</strong> {pairCount} armações de grau por {formatPrice(PAIR_COUPON.frameCents)} cada (2 por {pairPrice}).
          O desconto entra sozinho no pagamento.
        </p>
      </div>
    );
  }
  const pairOptions = (exclude: Set<string>) =>
    catalog
      .filter((p) => p.category !== "sol" && p.priceCents === PAIR_COUPON.listCents && !exclude.has(p.slug) && !p.variants.every(unavailable) && p.slug !== TEST_PRODUCT_SLUG && !p.demo)
      .slice(0, 8);
  if (pairCount === 1) {
    const options = pairOptions(new Set(items.map((i) => i.product.slug)));
    return (
      <section className={styles.box} data-state="offer" aria-labelledby="promo-dupla">
        <div className={styles.head}>
          <span className={styles.tagRow}>
            <span className={styles.tag}>Cupom {PAIR_COUPON.code}</span>
          </span>
          <h2 id="promo-dupla" className={styles.title}>
            Leve o segundo óculos de grau: as duas armações saem por {pairPrice}
          </h2>
          <p className={styles.text}>
            Com 2 óculos de grau no pedido (armação + lente de grau), cada armação sai por {formatPrice(PAIR_COUPON.frameCents)}. Escolha a
            segunda armação e monte a lente de grau dela. O cupom entra sozinho no pagamento.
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
                    <s>{formatPrice(p.priceCents)}</s> {formatPrice(PAIR_COUPON.frameCents)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
        <Link href="/catalogo" className={`btn btn-outline ${styles.more}`}>
          Escolher o segundo óculos
        </Link>
      </section>
    );
  }

  if (saved > 0) {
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
  if (eligible.length !== 1) return null;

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
