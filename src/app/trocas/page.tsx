import type { Metadata } from "next";
import { store, whatsappLink } from "@/lib/store";
import styles from "../texto.module.css";

export const metadata: Metadata = {
  title: "Trocas e devoluções",
  alternates: { canonical: "/trocas" },
  description: "Como desistir da compra, devolver ou relatar um problema no pedido feito no site da Óticas Olhar Fino.",
};

/*
 * Só o que a lei garante (Código de Defesa do Consumidor e Decreto 7.962/2013).
 * Regras próprias da loja (troca por gosto, prazo extra, garantia de fábrica)
 * entram aqui só depois de confirmadas pelo dono.
 */
export default function ReturnsPage() {
  return (
    <div className={`container section ${styles.page}`}>
      <span className="eyebrow">Seus direitos</span>
      <h1>Trocas e devoluções</h1>
      <p className={styles.lead}>Comprou pelo site e algo não saiu como esperava? Fale com a gente pelo WhatsApp e resolvemos juntos.</p>

      <section className={styles.prose}>
        <h2>Arrependimento: 7 dias para desistir</h2>
        <p>
          Em compras pela internet, você pode desistir em até <strong>7 dias corridos a partir do recebimento</strong>, sem precisar explicar o
          motivo (art. 49 do Código de Defesa do Consumidor). Nesse caso devolvemos os valores pagos, pelo mesmo meio de pagamento: estorno no
          cartão ou devolução do Pix.
        </p>

        <h2>Produto com defeito ou diferente do pedido</h2>
        <p>
          Se a armação ou as lentes chegarem com defeito, avariadas ou diferentes do que você comprou, avise a loja. Para produtos duráveis, como
          óculos, o prazo para reclamar de defeito é de 90 dias (art. 26 do Código de Defesa do Consumidor).
        </p>

        <h2>Como pedir</h2>
        <ol>
          <li>Mande uma mensagem no WhatsApp com o número do pedido e o que aconteceu. Fotos ajudam.</li>
          <li>A equipe confirma o pedido e explica como enviar o produto de volta.</li>
          <li>Quando o produto chega à loja, fazemos a troca, o conserto ou a devolução do valor, conforme o caso.</li>
        </ol>

        <h2>Ajuste da armação</h2>
        <p>
          Ajustes de encaixe no rosto são feitos na nossa loja, na {store.address.street}, {store.address.district}. Não fazemos ajuste a
          distância.
        </p>
      </section>

      <div className={styles.help}>
        <p>
          <strong>Precisa trocar ou devolver?</strong> Chame a equipe.
        </p>
        <a className="btn btn-outline" href={whatsappLink("Olá! Quero falar sobre troca ou devolução do meu pedido.")} target="_blank" rel="noopener noreferrer">
          Falar no WhatsApp
        </a>
      </div>
    </div>
  );
}
