import type { Metadata, Viewport } from "next";
import "@fontsource/dm-sans/400.css";
import "@fontsource/dm-sans/500.css";
import "@fontsource/dm-sans/600.css";
import "@fontsource/cormorant-garamond/500.css";
import "@fontsource/cormorant-garamond/600.css";
import "@fontsource/cormorant-garamond/600-italic.css";
import "./globals.css";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { store } from "@/lib/store";

export const metadata: Metadata = {
  title: {
    default: `${store.name} | Óculos de grau e de sol na Lapa`,
    template: `%s | ${store.name}`,
  },
  description:
    "Armações de grau e óculos de sol com atendimento de ótica de bairro. Escolha online e retire na loja da Lapa, em São Paulo.",
  // Enquanto o catálogo for de demonstração, o site não deve aparecer no Google.
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#4A1F2D",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR">
      <body>
        <a className="skip-link" href="#conteudo">
          Pular para o conteúdo
        </a>
        <p className="demo-notice" role="note">
          Site em construção: produtos, preços e estoque desta versão são de demonstração.
        </p>
        <Header />
        <main id="conteudo">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
