import Link from "next/link";
import { unavailable, availabilityLabel, swatchBackground, type Availability, type Product } from "@/lib/catalog";
import { formatPrice } from "@/lib/format";
import { ProductPhoto } from "./ProductPhoto";
import styles from "./ProductCard.module.css";

function bestAvailability(product: Product): Availability {
  const all = product.variants.map((v) => v.availability);
  if (all.includes("disponivel")) return "disponivel";
  if (all.includes("ultimas")) return "ultimas";
  if (all.includes("encomenda")) return "encomenda";
  return all.includes("reservado") ? "reservado" : "esgotado";
}

/** offerCents: preço de oferta da armação (mostra o preço cheio riscado). */
export function ProductCard({ product, priority = false, offerCents }: { product: Product; priority?: boolean; offerCents?: number }) {
  const first = product.variants.find(v => !unavailable(v)) ?? product.variants[0];
  const availability = bestAvailability(product);

  return (
    <article className={styles.card}>
      <Link href={`/produto/${product.slug}`} className={styles.link}>
        <div className={styles.media}>
          <ProductPhoto
            src={first.images[0]}
            alt={`Armação ${product.name}, ${first.colorName}`}
            shape={product.shape}
            color={first.swatch}
            priority={priority}
          />
          {first.images[1] && (
            <div className={styles.hover} aria-hidden="true">
              <ProductPhoto src={first.images[1]} alt="" shape={product.shape} />
            </div>
          )}
        </div>
        <div className={styles.body}>
          <p className={styles.meta}>
            {product.category === "sol" ? "Óculos de sol" : "Armação de grau"} · {product.shape} · {product.material}
          </p>
          <h3 className={styles.name}>{product.name}</h3>
          <div className={styles.row}>
            <span className={styles.price}>
              {offerCents !== undefined ? (
                <>
                  <s className={styles.was}>{formatPrice(product.priceCents)}</s> <span className={styles.offer}>{formatPrice(offerCents)}</span>
                </>
              ) : (
                formatPrice(product.priceCents)
              )}
              {product.demo && <span className={styles.demo}>preço de teste</span>}
            </span>
            <ul className={styles.swatches} aria-label={`${product.variants.length} ${product.variants.length === 1 ? "cor" : "cores"}`}>
              {product.variants.map((v) => (
                <li key={v.id} title={v.colorName} style={{ background: swatchBackground(v) }} />
              ))}
            </ul>
          </div>
          <span className={`availability availability-${availability}`}>{availabilityLabel[availability]}{unavailable(first) && " · Avise-me quando chegar"}</span>
        </div>
      </Link>
    </article>
  );
}
