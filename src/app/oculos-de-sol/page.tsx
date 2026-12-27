import type { Metadata } from "next";
import Link from "next/link";
import { CategoryPage } from "@/components/CategoryPage";

export const metadata: Metadata = {
  title: "Óculos de sol femininos e masculinos",
  description:
    "Óculos de sol com fotos reais, prontos para usar. Compre online com Pix ou cartão e receba em casa, com frete grátis para todo o Brasil. Ótica na Lapa, SP.",
  alternates: { canonical: "/oculos-de-sol" },
};

export default function SunglassesPage() {
  return (
    <CategoryPage
      category="sol"
      path="/oculos-de-sol"
      title="Óculos de sol"
      intro="Já vêm com as lentes solares, prontos para usar. Frete grátis para todo o Brasil."
    >
      <h2>Prove antes de escolher</h2>
      <p>
        Veja como a armação fica no seu rosto pelo <Link href="/provador">provador virtual</Link> ou venha provar na nossa{" "}
        <Link href="/otica-na-lapa">loja na Lapa</Link>. O pagamento é por Pix ou cartão, pelo Mercado Pago.
      </p>
    </CategoryPage>
  );
}
