import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductCard } from "@/components/ProductCard";
import { ProductDetails } from "@/components/ProductDetails";
import { ProductHighlights } from "@/components/ProductHighlights";
import { getProduct, getRelated } from "@/lib/catalog";
import { getCatalog } from "@/lib/catalog-server";

type Params = { slug: string };

export async function generateStaticParams(): Promise<Params[]> {
  return (await getCatalog()).map((product) => ({ slug: product.slug }));
}

// Produto cadastrado depois da publicação também ganha página (gerada no primeiro acesso).
export const dynamicParams = true;
export const revalidate = 60;

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params;
  const product = getProduct(await getCatalog(), slug);
  if (!product) return {};
  const photo = product.variants[0].images[0];
  return {
    title: product.name,
    description: product.description,
    // No WhatsApp, o link do produto mostra a foto da própria armação.
    openGraph: photo ? { title: `${product.name} | Óticas Olhar Fino`, description: product.description, images: [{ url: photo, width: 1000, height: 1000 }] } : undefined,
  };
}

export default async function ProductPage({ params }: { params: Promise<Params> }) {
  const { slug } = await params;
  const catalog = await getCatalog();
  const product = getProduct(catalog, slug);
  if (!product) notFound();
  const related = getRelated(catalog, product);

  return (
    <div className="container section" style={{ paddingTop: "1.5rem" }}>
      <nav aria-label="Você está em" style={{ fontSize: "0.88rem", marginBottom: "1.5rem" }}>
        <Link href="/catalogo">Catálogo</Link>
        <span aria-hidden="true"> / </span>
        <Link href={`/catalogo?categoria=${product.category}`}>{product.category === "sol" ? "Óculos de sol" : "Óculos de grau"}</Link>
        <span aria-hidden="true"> / </span>
        <span aria-current="page">{product.name}</span>
      </nav>

      <ProductDetails product={product} />

      <ProductHighlights product={product} />

      {related.length > 0 && (
        <section style={{ marginTop: "4.5rem" }} aria-labelledby="relacionados">
          <h2 id="relacionados">Você também pode gostar</h2>
          <div className="product-grid">
            {related.map((item) => (
              <ProductCard key={item.slug} product={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
