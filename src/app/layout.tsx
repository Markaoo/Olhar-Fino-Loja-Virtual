import type { Metadata, Viewport } from "next";
import Script from "next/script";
import "@fontsource/dm-sans/400.css";
import "@fontsource/dm-sans/500.css";
import "@fontsource/dm-sans/600.css";
import "@fontsource/cormorant-garamond/500.css";
import "@fontsource/cormorant-garamond/600.css";
import "@fontsource/cormorant-garamond/600-italic.css";
import "@/vendor/liquid-glass.min.css";
import "./globals.css";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { WhatsAppFloat } from "@/components/WhatsAppFloat";
import { ScrollReveal } from "@/components/ScrollReveal";
import { Analytics } from "@/components/Analytics";
import { themeScript } from "@/components/ThemeToggle";
import { CatalogProvider } from "@/components/CatalogProvider";
import { getCatalog } from "@/lib/catalog-server";
import { store } from "@/lib/store";

export const metadata: Metadata = {
  // Endereço público, para os links da prévia (og:image) saírem completos.
  metadataBase: new URL(process.env.SITE_URL ?? "https://olhar-fino-loja-virtual.vercel.app"),
  title: {
    default: `${store.name} | Óculos de grau e de sol na Lapa`,
    template: `%s | ${store.name}`,
  },
  description:
    "Armações de grau e óculos de sol com atendimento de ótica de bairro. Escolha online, monte suas lentes e receba em casa, com frete grátis para todo o Brasil. Loja na Lapa, em São Paulo.",
  // Aberto ao Google desde 17/12/2026 (catálogo real no Supabase). Carrinho, checkout e pedido ficam de fora em robots.ts.
  robots: { index: true, follow: true },
  openGraph: {
    type: "website",
    locale: "pt_BR",
    siteName: store.name,
  },
};

export const viewport: Viewport = {
  themeColor: "#4A1F2D",
};

/* Dados estruturados da loja: só informações públicas. */
const localBusiness = {
  "@context": "https://schema.org",
  "@type": "Optician",
  name: store.name,
  telephone: "+55 11 97890-0948",
  address: {
    "@type": "PostalAddress",
    streetAddress: store.address.street,
    addressLocality: store.address.city,
    addressRegion: store.address.state,
    addressCountry: "BR",
  },
  sameAs: [`https://www.instagram.com/${store.instagram}/`],
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const catalog = await getCatalog();
  return (
    // suppressHydrationWarning: o script do tema marca o <html> antes do React.
    <html lang="pt-BR" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <a className="skip-link" href="#conteudo">
          Pular para o conteúdo
        </a>
        <CatalogProvider products={catalog}>
          <Header />
          <main id="conteudo">{children}</main>
          <Footer />
          <WhatsAppFloat />
          <ScrollReveal />
          <Analytics />
        </CatalogProvider>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(localBusiness) }} />
        {/* Vidro líquido do cabeçalho (asimov-academy/liquid-glass-skill, MIT). Sem chamadas externas. */}
        <Script src="/vendor/liquid-glass/liquid-glass.min.js" strategy="afterInteractive" />
      </body>
    </html>
  );
}
