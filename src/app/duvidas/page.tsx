import type { Metadata } from "next";
import Link from "next/link";
import { store, whatsappLink } from "@/lib/store";
import styles from "../texto.module.css";

export const metadata: Metadata = {
  title: "Dúvidas frequentes",
  description: "Como comprar óculos de grau pelo site, enviar a receita, pagar com Pix ou cartão e receber em todo o Brasil ou retirar na loja da Lapa.",
};

/*
 * Respostas só sobre o que o site e a loja já fazem. Prazos de garantia,
 * política de troca e frete entram quando o dono confirmar os valores.
 */
const groups: { title: string; items: { q: string; a: React.ReactNode }[] }[] = [
  {
    title: "Receita e lentes",
    items: [
      {
        q: "Como compro óculos de grau pelo site?",
        a: (
          <>
            Escolha a armação, clique em <strong>Escolher lentes e comprar</strong> e siga as etapas: tipo de lente, campo de visão (no multifocal),
            tratamento e receita. No fim, o pedido vai para o carrinho.
          </>
        ),
      },
      {
        q: "Preciso ter a receita na hora da compra?",
        a: "Não. Você pode digitar os valores, mandar uma foto pelo WhatsApp depois do pedido ou levar a receita na loja. As lentes só são feitas depois que a equipe confere a receita.",
      },
      {
        q: "Não sei qual lente escolher. E agora?",
        a: (
          <>
            O <Link href="/lentes">guia de lentes</Link> mostra a espessura de cada opção para o seu grau e explica multifocal e tratamentos. Se ainda
            ficar em dúvida, a equipe indica pelo WhatsApp.
          </>
        ),
      },
      {
        q: "E se o meu grau não couber na lente que escolhi?",
        a: "Ao digitar a receita, o site avisa quando o grau passa do indicado para a lente. Se você mandar a receita depois, a equipe confere e fala com você antes de produzir.",
      },
      {
        q: "Não sei minha DP (distância pupilar).",
        a: "Sem problema. Ela é opcional no site. A equipe mede na loja ou orienta pelo WhatsApp.",
      },
    ],
  },
  {
    title: "Pagamento",
    items: [
      {
        q: "Quais formas de pagamento vocês aceitam no site?",
        a: "Pix e cartão de crédito, pelo Mercado Pago. No Pix, o QR Code e o código copia e cola aparecem na tela e a confirmação chega em segundos. No cartão, você digita os dados no ambiente seguro do Mercado Pago, com opção de parcelamento.",
      },
      {
        q: "O site guarda os dados do meu cartão?",
        a: "Não. O cartão é digitado no Mercado Pago. O site só recebe a confirmação de que o pagamento foi aprovado.",
      },
      {
        q: "Paguei com Pix e a página não atualizou.",
        a: "A página confere o pagamento sozinha a cada poucos segundos. Se demorar, toque em “Já paguei” ou mande o número do pedido no WhatsApp.",
      },
    ],
  },
  {
    title: "Retirada e entrega",
    items: [
      {
        q: "Como funciona a retirada na loja?",
        a: `Quando o pedido estiver pronto, a gente avisa pelo WhatsApp. A retirada é na ${store.address.street}, ${store.address.district}, e a equipe ajusta a armação no seu rosto sem custo.`,
      },
      {
        q: "Vocês entregam?",
        a: "Sim, para todo o Brasil. Escolha “Receber em casa” no checkout. O frete é combinado com a equipe pelo WhatsApp depois do pedido e pago à parte. O cálculo automático de frete vai entrar no site em breve.",
      },
      {
        q: "Quanto tempo demora?",
        a: "Óculos de sol e armações sem lente ficam prontos para retirada assim que o pedido é confirmado. Para lentes, o prazo aparece em cada opção e conta a partir da receita conferida.",
      },
    ],
  },
];

export default function FaqPage() {
  return (
    <div className={`container section ${styles.page}`}>
      <span className="eyebrow">Ajuda</span>
      <h1>Dúvidas frequentes</h1>
      <p className={styles.lead}>Respostas rápidas sobre receita, lentes, pagamento e retirada. Se faltar alguma coisa, fale com a gente.</p>

      {groups.map((group) => (
        <section key={group.title} className={styles.group} aria-labelledby={`g-${group.title}`}>
          <h2 id={`g-${group.title}`}>{group.title}</h2>
          {group.items.map((item) => (
            <details key={item.q} className={styles.item}>
              <summary>{item.q}</summary>
              <div>{item.a}</div>
            </details>
          ))}
        </section>
      ))}

      <div className={styles.help}>
        <p>
          <strong>Ainda com dúvida?</strong> A equipe responde pelo WhatsApp {store.whatsappDisplay}.
        </p>
        <a className="btn btn-primary" href={whatsappLink("Olá! Tenho uma dúvida sobre o site.")} target="_blank" rel="noopener noreferrer">
          Falar no WhatsApp
        </a>
      </div>
    </div>
  );
}
