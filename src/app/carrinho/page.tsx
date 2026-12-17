"use client";

import { unavailable } from "@/lib/catalog";
import Link from "next/link";
import { CartLine } from "@/components/CartLine";
import { FramePromo } from "@/components/FramePromo";
import { ProductCard } from "@/components/ProductCard";
import { useCatalog } from "@/components/CatalogProvider";
import { removeFromCart, useCart } from "@/lib/cart";
import { formatPrice } from "@/lib/format";
import { useEffect } from "react";
import { track } from "@/lib/analytics";
import styles from "./carrinho.module.css";

export default function CartPage() {
  const { items, subtotalCents } = useCart();
  const products = useCatalog();
  const hasItems = items.length > 0;
  useEffect(() => {
    if (hasItems) track("view_cart");
  }, [hasItems]);

  return (
    <div className="container section" style={{ paddingTop: "2.5rem" }}>
      <h1>Seu carrinho</h1>
      {items.length === 0 ? (
        <>
          <div className={styles.empty}>
            <p className="muted">Seu carrinho está vazio.</p>
            <Link href="/catalogo" className="btn btn-primary">
              Ver armações
            </Link>
          </div>
          <section className={styles.suggestions} aria-labelledby="sugestoes">
            <h2 id="sugestoes">Escolhidos da vitrine</h2>
            <div className="product-grid">
              {products.slice(0, 4).map((product) => (
                <ProductCard key={product.slug} product={product} />
              ))}
            </div>
          </section>
        </>
      ) : (
        <div className={styles.grid}>
          <div>
          <FramePromo items={items} />
          <ul className={styles.list}>
            {items.map((item) => (
              <CartLine key={item.id} item={item} onRemove={() => removeFromCart(item.id)} />
            ))}
          </ul>
          </div>
          <aside className={styles.summary} aria-label="Resumo">
            <div className={styles.row}>
              <span>Subtotal</span>
              <strong>{formatPrice(subtotalCents)}</strong>
            </div>
            <div className={styles.row}>
              <span>Entrega</span>
              <span style={{ color: "var(--ok)", fontWeight: 600 }}>Frete grátis</span>
            </div>
            {items.some(i => unavailable(i.variant)) ? <p role="alert">Remova as peças indisponíveis para continuar.</p> : <Link href="/checkout" className="btn btn-primary" style={{ width: "100%", marginTop: "1rem" }}>
              Finalizar compra
            </Link>}
            <Link href="/catalogo" className={styles.keep}>
              Continuar comprando
            </Link>
          </aside>
        </div>
      )}
    </div>
  );
}
