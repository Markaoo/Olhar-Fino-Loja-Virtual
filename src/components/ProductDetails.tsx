"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { unavailable, availabilityLabel, swatchBackground, type Product } from "@/lib/catalog";
import { addToCart } from "@/lib/cart";
import { formatPrice } from "@/lib/format";
import { hasTryOn } from "@/lib/tryon";
import { whatsappLink } from "@/lib/store";
import { RestockForm } from "./RestockForm";
import { LensFlow } from "./LensFlow";
import { ProductPhoto } from "./ProductPhoto";
import styles from "./ProductDetails.module.css";

export function ProductDetails({ product }: { product: Product }) {
  const router = useRouter();
  const [variantId, setVariantId] = useState((product.variants.find(v => !unavailable(v)) ?? product.variants[0]).id);
  const [flowOpen, setFlowOpen] = useState(false);
  const closeFlow = useCallback(() => setFlowOpen(false), []);
  const [photo, setPhoto] = useState(0);
  const variant = product.variants.find((v) => v.id === variantId) ?? product.variants[0];
  const isSun = product.category === "sol";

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
          <li>Lentes montadas e conferidas pela nossa equipe</li>
          <li>Frete grátis para todo o Brasil, com código de rastreio</li>
          <li>Pix ou cartão de crédito pelo Mercado Pago</li>
        </ul>

        <dl className={styles.specs}>
          <div>
            <dt>Formato</dt>
            <dd>{product.shape}</dd>
          </div>
          <div>
            <dt>Material</dt>
            <dd>{product.material}</dd>
          </div>
          <div>
            <dt>Estilo</dt>
            <dd>{product.audience}</dd>
          </div>
          <div>
            <dt>Cores</dt>
            <dd>{product.variants.length}</dd>
          </div>
        </dl>
        <p className={styles.small}>Ficou na dúvida se combina com o seu rosto? Mande uma foto no WhatsApp que a equipe ajuda a escolher.</p>
        {product.demo && <p className={styles.small}>Preço e disponibilidade de teste: o site ainda está em construção.</p>}
      </div>

      {!isSun && !unavailable(variant) && <LensFlow product={product} variant={variant} open={flowOpen} onClose={closeFlow} />}
    </div>
  );
}
