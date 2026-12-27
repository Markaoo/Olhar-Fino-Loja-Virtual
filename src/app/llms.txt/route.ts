import { AUDIENCE_LABEL, unavailable, type Product } from "@/lib/catalog";
import { getCatalog } from "@/lib/catalog-server";
import { SITE_URL, productTitle } from "@/lib/seo";
import { store } from "@/lib/store";

export const dynamic = "force-dynamic";

/*
 * /llms.txt: resumo da loja para assistentes de IA (formato de llmstxt.org).
 * Só o que já está publicado no site. Preço e estoque vêm do catálogo, então
 * não envelhecem. Nada de garantia, exame de vista ou prazo de entrega sem o dono.
 */
const brl = (cents: number) => `R$ ${(cents / 100).toFixed(2).replace(".", ",")}`;
const line = (text: string) => text.replace(/\s+/g, " ").trim();

function productLine(p: Product): string {
  const colors = p.variants.filter((v) => !unavailable(v)).map((v) => v.colorName);
  return `- [${line(productTitle(p))}](${SITE_URL}/produto/${p.slug}): ${brl(p.priceCents)}, ${AUDIENCE_LABEL[p.audience].toLowerCase()}, ${p.material}. Cores: ${line(colors.join(", "))}.`;
}

function section(title: string, products: Product[]): string[] {
  return products.length ? [`## ${title}`, "", ...products.map(productLine), ""] : [];
}

export async function GET() {
  const products = (await getCatalog()).filter((p) => !p.demo && p.variants.some((v) => !unavailable(v)));
  const { address } = store;
  const page = (name: string, path: string, note: string) => `- [${name}](${SITE_URL}${path}): ${note}`;

  const text = [
    `# ${store.name}`,
    "",
    `> Ótica com loja física na ${address.district}, em ${address.city}, e loja online de óculos de grau e de sol que entrega em todo o Brasil com frete grátis.`,
    "",
    "Loja física:",
    "",
    `- Endereço: ${address.street}, ${address.district}, ${address.city} - ${address.state}, CEP ${address.postalCode}`,
    ...store.hours.map((h) => `- ${h.label}: ${h.opens} às ${h.closes}`),
    "- Domingo: fechado",
    `- WhatsApp: ${store.whatsappDisplay}`,
    `- Mapa: ${store.mapsUrl}`,
    `- Instagram: https://www.instagram.com/${store.instagram}/`,
    "",
    "Compra online:",
    "",
    "- Entrega em casa, em todo o Brasil, com frete grátis",
    "- Pagamento por Pix ou cartão de crédito, com opção de parcelamento, pelo Mercado Pago",
    "- Armação com lentes de grau de visão simples, leitura ou multifocal, feitas depois que a equipe confere a receita",
    "- A receita pode ser digitada no site ou enviada por foto no WhatsApp depois do pedido",
    "- Provador virtual no navegador, com a câmera ou uma foto",
    "- Direito de arrependimento de 7 dias corridos após o recebimento, conforme o Código de Defesa do Consumidor",
    ...(products.length ? [`- Armações e óculos de sol a partir de ${brl(Math.min(...products.map((p) => p.priceCents)))} (lentes de grau à parte)`] : []),
    "",
    "## Páginas principais",
    "",
    page("Ótica na Lapa", "/otica-na-lapa", "endereço, horário e rota da loja física em São Paulo"),
    page("Comprar óculos online", "/comprar-oculos-online", "passo a passo da compra com receita e entrega em todo o Brasil"),
    page("Óculos de grau", "/oculos-de-grau", "armações femininas e masculinas"),
    page("Óculos de sol", "/oculos-de-sol", "modelos femininos e masculinos"),
    page("Guia de lentes", "/lentes", "espessura para cada grau, multifocal e tratamentos"),
    page("Provador virtual", "/provador", "prove as armações no seu rosto"),
    page("Dúvidas frequentes", "/duvidas", "receita, pagamento e entrega"),
    page("Trocas e devoluções", "/trocas", "arrependimento, defeito e ajuste"),
    "",
    ...section("Armações de grau à venda", products.filter((p) => p.category === "grau")),
    ...section("Óculos de sol à venda", products.filter((p) => p.category === "sol")),
  ].join("\n");

  return new Response(text, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      // Uma hora na borda; sem catálogo (banco fora do ar) não guarda a versão incompleta.
      "Cache-Control": products.length ? "public, max-age=0, s-maxage=3600" : "no-store",
    },
  });
}
