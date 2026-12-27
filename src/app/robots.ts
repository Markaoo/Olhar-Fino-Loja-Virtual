import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";

/** Carrinho, checkout, pedido, API e área da equipe não têm o que indexar. */
const disallow = ["/carrinho", "/checkout", "/pedido/", "/api/", "/equipe"];

/*
 * Robôs das IAs, liberados pelo nome (nomes conferidos em 27/12/2026 nas páginas oficiais).
 * Os de busca decidem se a loja aparece na resposta; GPTBot e ClaudeBot são os de treino.
 * Um robô citado aqui ignora a regra "*", por isso a lista do que é privado se repete.
 */
const aiBots = [
  "OAI-SearchBot",
  "ChatGPT-User",
  "GPTBot",
  "Claude-SearchBot",
  "Claude-User",
  "ClaudeBot",
  "PerplexityBot",
  "Perplexity-User",
];

/** Libera a loja para buscadores e assistentes de IA. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow },
      { userAgent: aiBots, allow: "/", disallow },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
