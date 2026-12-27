import type { MetadataRoute } from "next";
import { getCatalog } from "@/lib/catalog-server";
import { SITE_URL as site } from "@/lib/seo";

/** Mapa do site para o Google: páginas fixas e produtos reais (os de teste ficam de fora). */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const fixed: MetadataRoute.Sitemap = [
    { url: `${site}/`, changeFrequency: "daily", priority: 1 },
    { url: `${site}/catalogo`, changeFrequency: "daily", priority: 0.9 },
    { url: `${site}/oculos-de-grau`, changeFrequency: "daily", priority: 0.9 },
    { url: `${site}/oculos-de-sol`, changeFrequency: "daily", priority: 0.9 },
    { url: `${site}/otica-na-lapa`, changeFrequency: "monthly", priority: 0.9 },
    { url: `${site}/comprar-oculos-online`, changeFrequency: "monthly", priority: 0.9 },
    { url: `${site}/provador`, changeFrequency: "weekly", priority: 0.7 },
    { url: `${site}/lentes`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${site}/duvidas`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${site}/trocas`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${site}/privacidade`, changeFrequency: "yearly", priority: 0.2 },
  ];
  const products = (await getCatalog())
    .filter((p) => !p.demo)
    .map((p) => ({
      url: `${site}/produto/${p.slug}`,
      changeFrequency: "weekly" as const,
      priority: 0.8,
      images: p.variants.flatMap((v) => v.images).map((src) => new URL(src, `${site}/`).toString()),
    }));
  return [...fixed, ...products];
}
