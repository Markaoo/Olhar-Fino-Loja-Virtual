import { store } from "./store";
import type { Product } from "./catalog";

/*
 * O que o site conta aos buscadores (dados estruturados schema.org).
 * Só informação pública e verdadeira: preço e disponibilidade saem do catálogo,
 * endereço e horário são os do Perfil da Empresa no Google (conferidos em 27/12/2026).
 * Avaliações do Google NÃO entram aqui: o Google não aceita nota da própria loja.
 */
export const SITE_URL = (process.env.SITE_URL ?? "https://oticasolharfino.com.br").replace(/\/$/, "");
const STORE_ID = `${SITE_URL}/#loja`;
const absolute = (path: string) => new URL(path, `${SITE_URL}/`).toString();

/** JSON seguro para <script>: o texto do catálogo nunca fecha a tag. */
export const jsonLd = (data: unknown) => ({ __html: JSON.stringify(data).replace(/</g, "\\u003c") });

export function storeSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "Optician",
    "@id": STORE_ID,
    name: store.name,
    url: `${SITE_URL}/`,
    image: absolute("/campanha/estojo-oval-desktop.webp"),
    telephone: `+${store.whatsapp}`,
    address: {
      "@type": "PostalAddress",
      streetAddress: `${store.address.street} - ${store.address.district}`,
      addressLocality: store.address.city,
      addressRegion: store.address.state,
      postalCode: store.address.postalCode,
      addressCountry: "BR",
    },
    geo: { "@type": "GeoCoordinates", latitude: store.geo.lat, longitude: store.geo.lng },
    hasMap: store.mapsUrl,
    openingHoursSpecification: store.hours.map((h) => ({
      "@type": "OpeningHoursSpecification",
      dayOfWeek: h.days,
      opens: h.opens,
      closes: h.closes,
    })),
    sameAs: [`https://www.instagram.com/${store.instagram}/`],
  };
}

export function breadcrumbSchema(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({ "@type": "ListItem", position: i + 1, name: item.name, item: absolute(item.path) })),
  };
}

const AVAILABILITY = {
  disponivel: "InStock",
  ultimas: "LimitedAvailability",
  encomenda: "BackOrder",
  reservado: "OutOfStock",
  esgotado: "OutOfStock",
} as const;

/** Nome que diz o que a peça é: "Íris" sozinho não responde a busca nenhuma. */
export function productTitle(product: Product): string {
  const kind = product.category === "sol" ? "óculos de sol" : "armação de grau";
  return `${product.name}: ${kind} ${product.shape}${product.variants.length === 1 ? ` ${product.variants[0].colorName.toLowerCase()}` : ""}`;
}

export function productSchema(product: Product) {
  const url = absolute(`/produto/${product.slug}`);
  // A melhor situação entre as cores: se uma pode ser comprada, a peça está à venda.
  const best = (["disponivel", "ultimas", "encomenda"] as const).find((a) => product.variants.some((v) => v.availability === a)) ?? "esgotado";
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: productTitle(product),
    description: product.description,
    image: product.variants.flatMap((v) => v.images).map(absolute),
    sku: product.slug,
    url,
    category: product.category === "sol" ? "Óculos de sol" : "Armações de óculos de grau",
    color: product.variants.map((v) => v.colorName).join(", "),
    material: product.material,
    ...(product.details?.brand ? { brand: { "@type": "Brand", name: product.details.brand } } : {}),
    offers: {
      "@type": "Offer",
      url,
      priceCurrency: "BRL",
      price: (product.priceCents / 100).toFixed(2),
      availability: `https://schema.org/${AVAILABILITY[best]}`,
      itemCondition: "https://schema.org/NewCondition",
      seller: { "@id": STORE_ID },
    },
  };
}
