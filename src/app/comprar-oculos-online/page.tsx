import type { Metadata } from "next";
import Link from "next/link";
import { breadcrumbSchema, jsonLd } from "@/lib/seo";
import { store, whatsappLink } from "@/lib/store";
import styles from "../texto.module.css";

export const metadata: Metadata = {
  title: "Comprar óculos de grau online com frete grátis",
  description:
    "Compre óculos de grau pela internet: escolha a armação, monte as lentes com a sua receita, pague com Pix ou cartão e receba em casa, em todo o Brasil, com frete grátis.",
  alternates: { canonical: "/comprar-oculos-online" },
};

/* Só o que o site já faz. Sem prazo de entrega nem garantia: dependem do dono. */
export default function BuyOnlinePage() {
  const { address } = store;
  return (
    <div className={`container section ${styles.page}`}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={jsonLd(breadcrumbSchema([{ name: "Início", path: "/" }, { name: "Comprar óculos online", path: "/comprar-oculos-online" }]))}
      />
      <span className="eyebrow">Loja online</span>
      <h1>Comprar óculos de grau online</h1>
      <p className={styles.lead}>
        A Óticas Olhar Fino entrega em todo o Brasil, com frete grátis. Você escolhe a armação, a equipe confere a receita e os óculos chegam na sua casa com as
        lentes montadas.
      </p>

      <div className={styles.prose}>
        <h2>Como funciona</h2>
        <ol>
          <li>
            <strong>Escolha a armação.</strong> Veja os <Link href="/oculos-de-grau">óculos de grau</Link> e os <Link href="/oculos-de-sol">óculos de sol</Link>. No{" "}
            <Link href="/provador">provador virtual</Link>, dá para ver algumas armações no seu rosto.
          </li>
          <li>
            <strong>Monte as lentes.</strong> Visão simples, leitura ou multifocal. O <Link href="/lentes">guia de lentes</Link> mostra a espessura para o seu grau.
          </li>
          <li>
            <strong>Informe a receita.</strong> Digite os valores no site ou mande uma foto pelo WhatsApp depois do pedido.
          </li>
          <li>
            <strong>Pague com Pix ou cartão.</strong> O pagamento é pelo Mercado Pago, com opção de parcelamento no cartão.
          </li>
          <li>
            <strong>Receba em casa.</strong> Quando o pedido sai, você recebe o código de rastreio pelo WhatsApp.
          </li>
        </ol>

        <h2>Como saber se a armação serve</h2>
        <p>
          Use como referência os óculos que você já tem. As medidas costumam vir gravadas na haste, em três números: largura da lente, ponte e haste. Se ficar em
          dúvida, fale com a equipe pelo WhatsApp antes de comprar.
        </p>

        <h2>Quem está por trás do site</h2>
        <p>
          Uma ótica com loja física na {address.district}, em São Paulo: {address.street}. Quem mora perto também pode{" "}
          <Link href="/otica-na-lapa">visitar a loja</Link> para provar e ajustar os óculos.
        </p>

        <h2>Se você mudar de ideia</h2>
        <p>
          Em compras pela internet, você tem 7 dias corridos depois do recebimento para desistir. Veja como em <Link href="/trocas">trocas e devoluções</Link>. As
          outras perguntas estão em <Link href="/duvidas">dúvidas frequentes</Link>.
        </p>
      </div>

      <div className={styles.help}>
        <p>
          <strong>Quer ajuda para escolher?</strong> WhatsApp {store.whatsappDisplay}.
        </p>
        <a className="btn btn-primary" href={whatsappLink("Olá! Quero ajuda para comprar óculos pelo site.")} target="_blank" rel="noopener noreferrer">
          Falar no WhatsApp
        </a>
      </div>
    </div>
  );
}
