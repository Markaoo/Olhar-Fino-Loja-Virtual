import styles from "./TrustStrip.module.css";

/* Promessas que a loja já cumpre hoje. Não incluir prazo de garantia ou troca sem confirmação do dono. */
const items = [
  {
    title: "Retirada grátis na Lapa",
    text: "Com ajuste da armação no rosto",
    icon: <path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z M12 12.2a2.6 2.6 0 1 0 0-5.2 2.6 2.6 0 0 0 0 5.2z" />,
  },
  {
    title: "Receita conferida",
    text: "A equipe revisa antes de fazer as lentes",
    icon: <path d="M7 3h7l4 4v14H7z M14 3v4h4 M10 12h5 M10 16h5" />,
  },
  {
    title: "Pix ou cartão",
    text: "Pagamento seguro pelo Mercado Pago",
    icon: <path d="M6 11V8a6 6 0 0 1 12 0v3 M5 11h14v10H5z M12 15v2" />,
  },
  {
    title: "Atendimento de verdade",
    text: "Dúvidas respondidas no WhatsApp",
    icon: <path d="M4 20l1.4-4A8 8 0 1 1 8 18.6z M9 10h6 M9 13h4" />,
  },
];

export function TrustStrip() {
  return (
    <section className={styles.strip} aria-label="Por que comprar com a gente">
      <ul className={`container ${styles.list}`}>
        {items.map((item) => (
          <li key={item.title}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              {item.icon}
            </svg>
            <span>
              <strong>{item.title}</strong>
              <small>{item.text}</small>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
