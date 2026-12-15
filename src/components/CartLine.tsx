import { unavailable, availabilityLabel } from "@/lib/catalog";
import Link from "next/link";
import type { ResolvedItem } from "@/lib/cart";
import { formatPrice } from "@/lib/format";
import { prescriptionMethods } from "@/lib/lenses";
import { ProductPhoto } from "./ProductPhoto";
import styles from "./CartLine.module.css";

export function lensSummary(item: ResolvedItem): string[] {
  const { config, product } = item;
  if (config.use === "armacao") return [product.category === "sol" ? "Lentes solares originais" : "Somente a armação, sem lentes"];
  const out = item.lenses.map((l) => `${l.label}${l.priceCents ? ` · ${formatPrice(l.priceCents)}` : ""}`);
  if (config.use === "grau") {
    const method = prescriptionMethods.find((m) => m.id === config.prescriptionMethod);
    if (method) out.push(`Receita: ${method.summary}`);
  }
  return out;
}

export function CartLine({ item, onRemove, compact = false }: { item: ResolvedItem; onRemove?: () => void; compact?: boolean }) {
  return (
    <li className={styles.line} data-compact={compact}>
      <div className={styles.thumb}>
        <ProductPhoto
          src={item.variant.images[0]}
          alt={`${item.product.name}, ${item.variant.colorName}`}
          shape={item.product.shape}
          color={item.variant.swatch}
          sizes="120px"
        />
      </div>
      <div className={styles.info}>
        <p className={styles.name}>
          <Link href={`/produto/${item.product.slug}`}>{item.product.name}</Link>
          <span> · {item.variant.colorName}</span>
        </p>
        {unavailable(item.variant) && <strong>{availabilityLabel[item.variant.availability]} · <Link href={`/produto/${item.product.slug}`}>Avise-me quando chegar</Link></strong>}
        <p className={styles.detail}>
          Armação ·{" "}
          {item.frameListCents ? (
            <>
              <s>{formatPrice(item.frameListCents)}</s> <strong className={styles.promo}>{formatPrice(item.framePriceCents)} na promoção</strong>
            </>
          ) : (
            formatPrice(item.framePriceCents)
          )}
        </p>
        <ul className={styles.lenses}>
          {lensSummary(item).map((text) => (
            <li key={text}>{text}</li>
          ))}
        </ul>
        {onRemove && (
          <button type="button" className={styles.remove} onClick={onRemove}>
            Remover
          </button>
        )}
      </div>
      <p className={styles.price}>{formatPrice(item.totalCents)}</p>
    </li>
  );
}
