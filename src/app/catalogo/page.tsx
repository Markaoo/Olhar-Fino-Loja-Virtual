import type { Metadata } from "next";
import { Suspense } from "react";
import { CatalogBrowser } from "@/components/CatalogBrowser";
import { FRAME_PROMO, framePromoActive } from "@/lib/pricing";
import { PromoTimer } from "@/components/PromoCountdown";
import { formatPrice } from "@/lib/format";
import { getCatalog } from "@/lib/catalog-server";

export const metadata: Metadata = {
  title: "Armações de óculos de grau e de sol",
  // Os filtros (?formato=, ?categoria=) são a mesma página para o Google.
  alternates: { canonical: "/catalogo" },
  description: "Armações de grau e óculos de sol da Óticas Olhar Fino. Filtre por formato, material, estilo e preço.",
};

/*
 * Quem chega do anúncio cai aqui pelo celular: a promoção fica numa linha só e
 * as armações aparecem já na primeira tela (17/12/2026, a pedido do dono).
 */
const promoTotal = formatPrice(FRAME_PROMO.minFrames * FRAME_PROMO.promoCents).replace(/,00$/, "");

export default async function CatalogPage() {
  const products = await getCatalog();
  return (
    <>
    {framePromoActive() && (
      <p
        className="tema-fixo"
        style={{ margin: 0, padding: "0.55rem 1rem", background: "#4a1f2d", color: "#fff9ef", fontSize: "0.85rem", lineHeight: 1.4, textAlign: "center" }}
      >
        <strong style={{ color: "#ffda93" }}>
          {FRAME_PROMO.minFrames} armações por {promoTotal}
        </strong>{" "}
        · lentes à parte · <PromoTimer />
      </p>
    )}
    <div className="container section" style={{ paddingTop: "1rem" }}>
      <h1 style={{ fontSize: "clamp(1.5rem, 5vw, 2.2rem)", margin: "0 0 0.75rem" }}>Armações</h1>
      <Suspense fallback={<p className="muted">Carregando catálogo…</p>}>
        <CatalogBrowser products={products} />
      </Suspense>
    </div>
    </>
  );
}
