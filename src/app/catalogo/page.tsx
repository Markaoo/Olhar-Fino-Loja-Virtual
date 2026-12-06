import type { Metadata } from "next";
import { Suspense } from "react";
import { CatalogBrowser } from "@/components/CatalogBrowser";
import { products } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "Catálogo",
  description: "Armações de grau e óculos de sol da Óticas Olhar Fino. Filtre por formato, material, estilo e preço.",
};

export default function CatalogPage() {
  return (
    <div className="container section" style={{ paddingTop: "2.5rem" }}>
      <span className="eyebrow">Catálogo</span>
      <h1>Encontre a sua armação</h1>
      <p className="muted" style={{ maxWidth: 620, marginBottom: "2rem" }}>
        Filtre por formato, material e estilo. Gostou de algum? Chame a gente no WhatsApp ou venha provar na loja da Lapa.
      </p>
      <Suspense fallback={<p className="muted">Carregando catálogo…</p>}>
        <CatalogBrowser products={products} />
      </Suspense>
    </div>
  );
}
