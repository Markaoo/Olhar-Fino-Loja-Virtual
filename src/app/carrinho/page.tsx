"use client";

import Link from "next/link";
import { CartLine } from "@/components/CartLine";
import { removeFromCart, useCart } from "@/lib/cart";
import { formatPrice } from "@/lib/format";
import styles from "./carrinho.module.css";

export default function CartPage() {
  const { items, subtotalCents } = useCart();

  return (
    <div className="container section" style={{ paddingTop: "2.5rem" }}>
      <h1>Seu carrinho</h1>
      {items.length === 0 ? (
        <div className={styles.empty}>
          <p className="muted">Seu carrinho está vazio.</p>
          <Link href="/catalogo" className="btn btn-primary">
            Ver armações
          </Link>
        </div>
      ) : (
        <div className={styles.grid}>
          <ul className={styles.list}>
            {items.map((item) => (
              <CartLine key={item.id} item={item} onRemove={() => removeFromCart(item.id)} />
            ))}
          </ul>
          <aside className={styles.summary} aria-label="Resumo">
            <div className={styles.row}>
              <span>Subtotal</span>
              <strong>{formatPrice(subtotalCents)}</strong>
            </div>
            <div className={styles.row}>
              <span>Entrega</span>
              <span className="muted">escolha no próximo passo</span>
            </div>
            <Link href="/checkout" className="btn btn-primary" style={{ width: "100%", marginTop: "1rem" }}>
              Finalizar compra
            </Link>
            <Link href="/catalogo" className={styles.keep}>
              Continuar comprando
            </Link>
          </aside>
        </div>
      )}
    </div>
  );
}
