import type { Metadata } from "next";
import Link from "next/link";
import { CategoryPage } from "@/components/CategoryPage";

export const metadata: Metadata = {
  title: "Óculos de grau: armações femininas e masculinas",
  description:
    "Armações de óculos de grau com fotos reais. Escolha o modelo, monte as lentes com a sua receita e receba em casa, com frete grátis para todo o Brasil. Ótica na Lapa, SP.",
  alternates: { canonical: "/oculos-de-grau" },
};

export default function PrescriptionGlassesPage() {
  return (
    <CategoryPage
      category="grau"
      path="/oculos-de-grau"
      title="Óculos de grau"
      intro="Escolha a armação e monte as lentes com a sua receita. Frete grátis para todo o Brasil."
    >
      <h2>Como comprar óculos de grau pelo site</h2>
      <p>
        Escolha a armação, o tipo de lente e o tratamento. A receita pode ser digitada na hora ou enviada depois, por foto, no WhatsApp. As lentes
        só são feitas depois que a equipe confere a receita.
      </p>
      <p>
        Na dúvida sobre a lente, o <Link href="/lentes">guia de lentes</Link> compara a espessura para o seu grau e explica o multifocal. Para ver a
        armação no rosto, use o <Link href="/provador">provador virtual</Link> ou venha à nossa <Link href="/otica-na-lapa">loja na Lapa</Link>.
      </p>
    </CategoryPage>
  );
}
