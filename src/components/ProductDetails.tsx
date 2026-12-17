"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { track } from "@/lib/analytics";
import { unavailable, availabilityLabel, swatchBackground, AUDIENCE_LABEL, MATERIAL_LABEL, SHAPE_LABEL, type Product } from "@/lib/catalog";
import { addToCart } from "@/lib/cart";
import { formatPrice } from "@/lib/format";
import { hasTryOn } from "@/lib/tryon";
import { whatsappLink } from "@/lib/store";
import { RestockForm } from "./RestockForm";
import { LensFlow } from "./LensFlow";
import { ProductPhoto } from "./ProductPhoto";
import { FRAME_PROMO } from "@/lib/pricing";
import { useFramePromoActive } from "@/lib/useFramePromoActive";
import { PromoTimer } from "./PromoCountdown";
import { FrameOutline } from "./FramePlaceholder";
import styles from "./ProductDetails.module.css";

const TRUCK = "M3 7h11v9H3z M14 10h4l3 3v3h-7z M7 18.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z M17 18.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z";
const CARD = "M3 6h18v12H3z M3 10h18 M7 15h4";
const PERKS = [
  { title: "Lentes montadas na loja", text: "Receita conferida pela equipe", icon: "M14.5 5.5l4 4-9 9H5.5v-4z M12.5 7.5l4 4" },
  { title: "Frete grátis", text: "Todo o Brasil, com rastreio", icon: TRUCK },
  { title: "Pix ou cartão", text: "Pelo Mercado Pago", icon: CARD },
];
const PERKS_SUN = [
  { title: "Pronto para usar", text: "Já vem com as lentes solares", icon: "M12 4v2 M12 18v2 M4 12h2 M18 12h2 M6.3 6.3l1.4 1.4 M16.3 16.3l1.4 1.4 M6.3 17.7l1.4-1.4 M16.3 7.7l1.4-1.4 M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z" },
  PERKS[1],
  PERKS[2],
];

export function ProductDetails({ product, promoAtRender }: { product: Product; promoAtRender: boolean }) {
  const router = useRouter();
  const promoActive = useFramePromoActive(promoAtRender);
  const [variantId, setVariantId] = useState((product.variants.find(v => !unavailable(v)) ?? product.variants[0]).id);
  const [flowOpen, setFlowOpen] = useState(false);
  const closeFlow = useCallback(() => setFlowOpen(false), []);
  const [photo, setPhoto] = useState(0);
  const variant = product.variants.find((v) => v.id === variantId) ?? product.variants[0];
  const isSun = product.category === "sol";
  useEffect(() => track("view_product", { product: product.slug, value: product.priceCents }), [product.slug, product.priceCents]);

  const message =
    `Olá! Vi no site a armação ${product.name} (${variant.colorName}), ` +
    `${formatPrice(product.priceCents)}. Pode me ajudar?`;

  const buySun = () => {
    addToCart({ slug: product.slug, variantId: variant.id, config: { use: "armacao" } });
    router.push("/carrinho");
  };

  return (
    <div className={styles.grid}>
      <div className={styles.gallery}>
        <ProductPhoto
          src={variant.images[photo] ?? variant.images[0]}
          alt={`Armação ${product.name}, ${variant.colorName}, foto ${photo + 1}`}
          shape={product.shape}
          color={variant.swatch}
          sizes="(max-width: 880px) 100vw, 600px"
          priority
        />
        {variant.images.length > 1 && (
          <div className={styles.thumbs} role="group" aria-label="Fotos">
            {variant.images.map((src, i) => (
              <button key={src} type="button" data-active={i === photo} aria-label={`Ver foto ${i + 1}`} onClick={() => setPhoto(i)}>
                <ProductPhoto src={src} alt="" shape={product.shape} sizes="96px" />
              </button>
            ))}
          </div>
        )}
      </div>

      <div className={styles.info}>
        <div className={styles.tags}>
          <span className="tag">{isSun ? "Óculos de sol" : "Armação de grau"}</span>
          {product.ref && <span className="tag">Ref. {product.ref}</span>}
        </div>
        <h1 className={styles.name}>{product.name}</h1>
        <p className={styles.price}>
          {formatPrice(product.priceCents)}
          <span className={styles.priceNote}>{isSun ? "com lentes solares" : "só a armação · lentes na próxima etapa"}</span>
        </p>
        {promoAtRender && promoActive && (
          <p className={styles.promo}>
            <strong>Leve duas:</strong> cada armação sai por {formatPrice(FRAME_PROMO.promoCents)}
            <PromoTimer className={styles.promoTimer} />
          </p>
        )}
        <p className={styles.description}>{product.description}</p>

        <fieldset className={styles.variants}>
          <legend>
            Cor: <strong>{variant.colorName}</strong>
          </legend>
          <div className={styles.swatches}>
            {product.variants.map((v) => (
              <label key={v.id} className={styles.swatch} data-checked={v.id === variantId} title={v.colorName}>
                <input
                  type="radio"
                  name="cor"
                  value={v.id}
                  className="visually-hidden"
                  checked={v.id === variantId}
                  onChange={() => {
                    setVariantId(v.id);
                    setPhoto(0);
                    setFlowOpen(false);
                  }}
                />
                <span style={{ background: swatchBackground(v) }} aria-hidden="true" />
                <span className="visually-hidden">{v.colorName} · {availabilityLabel[v.availability]}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <p className={`availability availability-${variant.availability}`}>{availabilityLabel[variant.availability]}</p>

        <div className={styles.actions}>
          {unavailable(variant) ? (
            <RestockForm key={variant.id} variant={variant} />
          ) : isSun ? (
            <button type="button" className={`btn btn-primary ${styles.buy}`} onClick={buySun}>
              Adicionar ao carrinho
            </button>
          ) : (
            <button type="button" className={`btn btn-primary ${styles.buy}`} onClick={() => setFlowOpen(true)}>
              Escolher lentes e comprar
            </button>
          )}
          <a className="btn btn-outline" href={whatsappLink(message)} target="_blank" rel="noopener noreferrer">
            Tirar dúvida no WhatsApp
          </a>
          {hasTryOn(product.slug) && (
            <Link className={`btn btn-outline ${styles.tryOn}`} href={`/provador?modelo=${product.slug}`}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M3 12c0-2 1.5-3.5 4-3.5s4 1.5 4 3.5-1.5 3.5-4 3.5S3 14 3 12z M13 12c0-2 1.5-3.5 4-3.5s4 1.5 4 3.5-1.5 3.5-4 3.5-4-1.5-4-3.5z M11 11.7c.7-.4 1.3-.4 2 0" />
              </svg>
              Provar no rosto
            </Link>
          )}
        </div>
        {!isSun && (
          <p className={styles.small}>
            Na dúvida sobre a lente? <Link href="/lentes">Veja o guia de lentes</Link> com comparador de espessura e simulador de tratamentos.
          </p>
        )}
        <ul className={styles.perks}>
          {(isSun ? PERKS_SUN : PERKS).map((perk) => (
            <li key={perk.title}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d={perk.icon} />
              </svg>
              <span>
                <strong>{perk.title}</strong>
                <small>{perk.text}</small>
              </span>
            </li>
          ))}
        </ul>

        <section className={styles.sheet} aria-labelledby="ficha">
          <h2 id="ficha" className={styles.sheetTitle}>
            Ficha da armação
          </h2>
          <dl className={styles.specs}>
            <div>
              <dt>Formato</dt>
              <dd>
                <FrameOutline shape={product.shape} className={styles.specShape} />
                {SHAPE_LABEL[product.shape]}
              </dd>
            </div>
            <div>
              <dt>Material</dt>
              <dd>{MATERIAL_LABEL[product.material]}</dd>
            </div>
            <div>
              <dt>Estilo</dt>
              <dd>{AUDIENCE_LABEL[product.audience]}</dd>
            </div>
            {product.details?.brand && (
              <div>
                <dt>Marca</dt>
                <dd>{product.details.brand}</dd>
              </div>
            )}
            {product.measurements && (
              <div>
                <dt>Medidas</dt>
                <dd className={styles.specMeasures}>
                  <span title="Largura da lente">{product.measurements.lens}</span>
                  <i aria-hidden="true">▢</i>
                  <span title="Ponte">{product.measurements.bridge}</span>
                  <i aria-hidden="true">—</i>
                  <span title="Haste">{product.measurements.temple}</span>
                  <em>mm</em>
                </dd>
              </div>
            )}
            <div>
              <dt>{product.variants.length > 1 ? `${product.variants.length} cores` : "Cor"}</dt>
              <dd className={styles.specColors}>
                {product.variants.map((v) => (
                  <span key={v.id} title={v.colorName} style={{ background: swatchBackground(v) }} />
                ))}
                {product.variants.length === 1 && <span className={styles.specColorName}>{product.variants[0].colorName}</span>}
              </dd>
            </div>
          </dl>
        </section>
        <p className={styles.small}>Ficou na dúvida se combina com o seu rosto? Mande uma foto no WhatsApp que a equipe ajuda a escolher.</p>
        {product.demo && <p className={styles.small}>Preço e disponibilidade de teste: o site ainda está em construção.</p>}
      </div>

      {!isSun && !unavailable(variant) && <LensFlow product={product} variant={variant} open={flowOpen} onClose={closeFlow} />}
    </div>
  );
}
