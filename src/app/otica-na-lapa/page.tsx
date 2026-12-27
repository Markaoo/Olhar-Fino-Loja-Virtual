import type { Metadata } from "next";
import Link from "next/link";
import { breadcrumbSchema, jsonLd } from "@/lib/seo";
import { store, whatsappLink } from "@/lib/store";
import styles from "../texto.module.css";

export const metadata: Metadata = {
  title: "Ótica na Lapa, São Paulo: endereço e horário",
  description:
    "Óticas Olhar Fino: Rua Barão de Jundiaí, 149, loja 01, Lapa, São Paulo. Veja o horário, o WhatsApp e a rota no Google Maps, Waze ou Apple Maps.",
  alternates: { canonical: "/otica-na-lapa" },
};

const routes = [
  { label: "Google Maps", href: store.mapsUrl },
  { label: "Waze", href: store.wazeUrl },
  { label: "Apple Maps", href: store.appleMapsUrl },
];

/* Página da loja física. Só o que está confirmado: nada de exame, convênio, garantia ou estacionamento sem o dono. */
export default function StorePage() {
  const { address } = store;
  return (
    <div className={`container section ${styles.page}`}>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(breadcrumbSchema([{ name: "Início", path: "/" }, { name: "Ótica na Lapa", path: "/otica-na-lapa" }]))} />
      <span className="eyebrow">Nossa loja</span>
      <h1>Ótica na Lapa, em São Paulo</h1>
      <p className={styles.lead}>Venha provar as armações, tirar dúvidas sobre lentes e ajustar os seus óculos com a equipe da Olhar Fino.</p>

      <div className={styles.prose}>
        <h2>Endereço</h2>
        <address style={{ fontStyle: "normal" }}>
          <p>
            {address.street}
            <br />
            {address.district}, {address.city} - {address.state}, {address.postalCode}
          </p>
        </address>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.7rem" }}>
          {routes.map((route) => (
            <a key={route.label} className="btn btn-outline" href={route.href} target="_blank" rel="noopener noreferrer">
              {route.label}
            </a>
          ))}
        </div>

        <h2>Horário</h2>
        <ul>
          {store.hours.map((h) => (
            <li key={h.label}>
              {h.label}: {h.opens} às {h.closes}
            </li>
          ))}
          <li>Domingo: fechado</li>
        </ul>
        <p>Em feriados o horário pode mudar. Confira no Google Maps ou no WhatsApp antes de vir.</p>

        <h2>O que você encontra</h2>
        <ul>
          <li>
            <Link href="/oculos-de-grau">Armações de grau</Link> e <Link href="/oculos-de-sol">óculos de sol</Link> femininos e masculinos
          </li>
          <li>
            Lentes de visão simples, de leitura e multifocais (<Link href="/lentes">veja o guia de lentes</Link>)
          </li>
          <li>Conferência da receita pela equipe e ajuste da armação</li>
        </ul>
      </div>

      <div className={styles.help}>
        <p>
          <strong>Quer falar antes de vir?</strong> WhatsApp {store.whatsappDisplay}.
        </p>
        <a className="btn btn-primary" href={whatsappLink("Olá! Quero visitar a loja da Lapa.")} target="_blank" rel="noopener noreferrer">
          Falar no WhatsApp
        </a>
      </div>
    </div>
  );
}
