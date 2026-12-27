import { Suspense } from "react";
import type { Category } from "@/lib/catalog";
import { getCatalog } from "@/lib/catalog-server";
import { breadcrumbSchema, jsonLd } from "@/lib/seo";
import { CatalogBrowser } from "./CatalogBrowser";

/** Página própria de uma categoria, com endereço que o Google consegue mostrar (os filtros ?categoria= não têm). */
export async function CategoryPage({
  category,
  path,
  title,
  intro,
  children,
}: {
  category: Category;
  path: string;
  title: string;
  intro: string;
  children: React.ReactNode;
}) {
  const products = (await getCatalog()).filter((p) => p.category === category);
  return (
    <div className="container section" style={{ paddingTop: "1rem" }}>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(breadcrumbSchema([{ name: "Catálogo", path: "/catalogo" }, { name: title, path }]))} />
      <h1 style={{ fontSize: "clamp(1.5rem, 5vw, 2.2rem)", margin: "0 0 0.35rem" }}>{title}</h1>
      <p className="muted" style={{ margin: "0 0 1rem", maxWidth: "62ch" }}>
        {intro}
      </p>
      <Suspense fallback={<p className="muted">Carregando catálogo…</p>}>
        <CatalogBrowser products={products} hideCategory />
      </Suspense>
      <div style={{ marginTop: "3.5rem", maxWidth: "68ch" }}>{children}</div>
    </div>
  );
}
