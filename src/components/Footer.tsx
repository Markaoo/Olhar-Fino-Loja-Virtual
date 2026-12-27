import Link from "next/link";
import { store, whatsappLink } from "@/lib/store";
import { LogoMark } from "./LogoMark";
import styles from "./Footer.module.css";

export function Footer() {
  const { address } = store;
  return (
    <footer className={`tema-fixo ${styles.footer}`}>
      <div className={`container ${styles.grid}`}>
        <div>
          <p className={styles.brand}>
            <LogoMark variant="dark" className={styles.mark} />
            <span>
              <small>Óticas</small>
              Olhar Fino
            </span>
          </p>
          <p className={styles.small}>Ótica de bairro na Lapa, com entrega para todo o Brasil.</p>
          <p className={styles.small}>Pagamento por Pix ou cartão de crédito, processado pelo Mercado Pago.</p>
        </div>

        <div>
          <h2 className={styles.title}>Loja</h2>
          <address className={styles.small}>
            {address.street}
            <br />
            {address.district}, {address.city} - {address.state}
          </address>
          <Link className={styles.link} href="/otica-na-lapa">
            Horário e como chegar
          </Link>
        </div>

        <div>
          <h2 className={styles.title}>Atendimento</h2>
          <a className={styles.link} href={whatsappLink()} target="_blank" rel="noopener noreferrer">
            WhatsApp {store.whatsappDisplay}
          </a>
          <a
            className={styles.link}
            href={`https://www.instagram.com/${store.instagram}/`}
            target="_blank"
            rel="noopener noreferrer"
          >
            Instagram @{store.instagram}
          </a>
        </div>

        <div>
          <h2 className={styles.title}>Navegue</h2>
          <Link className={styles.link} href="/oculos-de-grau">
            Óculos de grau
          </Link>
          <Link className={styles.link} href="/oculos-de-sol">
            Óculos de sol
          </Link>
          <Link className={styles.link} href="/comprar-oculos-online">
            Como comprar online
          </Link>
          <Link className={styles.link} href="/lentes">
            Guia de lentes
          </Link>
          <Link className={styles.link} href="/duvidas">
            Dúvidas frequentes
          </Link>
          <Link className={styles.link} href="/trocas">
            Trocas e devoluções
          </Link>
          <Link className={styles.link} href="/privacidade">
            Privacidade
          </Link>
        </div>
      </div>
      <div className={`container ${styles.bottom}`}>
        <span>
          © {new Date().getFullYear()} {store.legalName || store.name}
          {store.cnpj && ` · CNPJ ${store.cnpj}`}
        </span>
        <span>Imagens de ambiente ilustrativas</span>
      </div>
    </footer>
  );
}
