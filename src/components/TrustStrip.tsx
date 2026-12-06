import styles from "./TrustStrip.module.css";

/* Promessas que a loja já cumpre hoje. Não incluir prazo de garantia ou troca sem confirmação do dono. */
const items = [
  {
    title: "Entrega para todo o Brasil",
    text: "Ou retire grátis na Lapa, com ajuste",
    icon: <path d="M3 7h11v9H3z M14 10h4l3 3v3h-7z M7 18.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z M17 18.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z" />,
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
