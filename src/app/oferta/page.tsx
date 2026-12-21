import type { Metadata } from "next";
import { unavailable } from "@/lib/catalog";
import { getCatalog } from "@/lib/catalog-server";
import { promo49Product } from "@/lib/promo49";
import { OfertaClient } from "@/components/OfertaClient";

/*
 * Página da oferta R$ 49 (dono, 20/12/2026). Só se chega por anúncio: fica fora
 * da busca do Google e do mapa do site. Ao abrir, começa o relógio de 20 minutos
 * da pessoa (ver src/lib/promo49.ts).
 */
export const metadata: Metadata = {
  title: "Oferta: armações por R$ 49",
  description: "Armações de grau selecionadas por R$ 49 na compra com lente de grau. Frete grátis para todo o Brasil.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function OfertaPage() {
  const catalog = await getCatalog();
  const products = catalog.filter((p) => promo49Product(p) && (!p.demo || process.env.NODE_ENV !== "production") && !p.variants.every(unavailable));
  return <OfertaClient products={products} />;
}
