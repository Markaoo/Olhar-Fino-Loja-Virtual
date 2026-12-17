import type { MetadataRoute } from "next";

const site = process.env.SITE_URL ?? "https://oticasolharfino.com.br";

/** Libera a loja para buscadores; carrinho, checkout, pedido e API não têm o que indexar. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/carrinho", "/checkout", "/pedido/", "/api/", "/equipe"] }],
    sitemap: `${site}/sitemap.xml`,
    host: site,
  };
}
