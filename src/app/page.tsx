import Link from "next/link";
import { ProductCard } from "@/components/ProductCard";
import { ProductPhoto } from "@/components/ProductPhoto";
import { products } from "@/lib/catalog";
import { store, whatsappLink } from "@/lib/store";
import styles from "./page.module.css";

const steps = [
  { title: "Escolha a armação", text: "Navegue pelo catálogo e filtre por formato, material e estilo." },
  { title: "Mande a receita", text: "Fale com a gente no WhatsApp. A equipe confere a receita e indica as lentes." },
  { title: "Montagem na loja", text: "As lentes são montadas e a armação é ajustada por quem entende." },
  { title: "Retire na Lapa", text: "Busque na loja e faça o ajuste final no rosto, sem pressa." },
];

export default function HomePage() {
  const featured = products.slice(0, 4);

  return (
    <>
      <section className={styles.hero}>
        <div className={`container ${styles.heroGrid}`}>
          <div>
            <span className="eyebrow">Ótica na Lapa · São Paulo</span>
            <h1 className={styles.heroTitle}>
              Óculos escolhidos com <em>olhar fino</em>.
            </h1>
            <p className={styles.heroText}>
              Armações de grau e óculos de sol com o cuidado de ótica de bairro. Escolha pelo site e conte com a nossa equipe da receita à
              entrega.
            </p>
            <div className={styles.heroActions}>
              <Link href="/catalogo" className="btn btn-primary">
                Ver catálogo
              </Link>
              <a
                href={whatsappLink("Olá! Vim pelo site e quero ajuda para escolher meus óculos.")}
                className="btn btn-outline"
                target="_blank"
                rel="noopener noreferrer"
              >
                Ajuda para escolher
              </a>
            </div>
          </div>
          <div className={styles.heroArt} aria-hidden="true">
            <div className={styles.heroCard}>
              <ProductPhoto src="/produtos/sumare-1.jpg" alt="" shape="gatinho" sizes="(max-width: 880px) 70vw, 420px" priority />
            </div>
            <div className={`${styles.heroCard} ${styles.heroCardBack}`}>
              <ProductPhoto src="/produtos/perdizes-1.jpg" alt="" shape="gatinho" sizes="(max-width: 880px) 70vw, 420px" />
            </div>
          </div>
        </div>
      </section>

      <section className="container section" aria-labelledby="categorias">
        <h2 id="categorias" className="visually-hidden">
          Categorias
        </h2>
        <div className={styles.categories}>
          <Link href="/catalogo?categoria=grau" className={`${styles.category} ${styles.categoryGrau}`}>
            <span className="eyebrow">Para enxergar bem</span>
            <span className={styles.categoryTitle}>Óculos de grau</span>
            <span className={styles.categoryLink}>Ver armações →</span>
          </Link>
          <Link href="/catalogo?categoria=sol" className={`${styles.category} ${styles.categorySol}`}>
            <span className="eyebrow">Para os dias claros</span>
            <span className={styles.categoryTitle}>Óculos de sol</span>
            <span className={styles.categoryLink}>Ver modelos →</span>
          </Link>
        </div>
      </section>

      <section className="container" aria-labelledby="destaques">
        <div className={styles.sectionHead}>
          <div>
            <span className="eyebrow">Destaques</span>
            <h2 id="destaques">Escolhidos da vitrine</h2>
          </div>
          <Link href="/catalogo" className="btn btn-outline">
            Ver todos
          </Link>
        </div>
        <div className={styles.featured}>
          {featured.map((product) => (
            <ProductCard key={product.slug} product={product} priority />
          ))}
        </div>
      </section>

      <section id="como-funciona" className="container section" aria-labelledby="como-funciona-titulo">
        <span className="eyebrow">Como funciona</span>
        <h2 id="como-funciona-titulo">Do site ao seu rosto</h2>
        <ol className={styles.steps}>
          {steps.map((step, index) => (
            <li key={step.title} className={styles.step}>
              <span className={styles.stepNumber}>{index + 1}</span>
              <h3>{step.title}</h3>
              <p className="muted">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section id="loja" className={styles.storeBand} aria-labelledby="loja-titulo">
        <div className={`container ${styles.storeGrid}`}>
          <div>
            <span className={`eyebrow ${styles.storeEyebrow}`}>Venha provar</span>
            <h2 id="loja-titulo" className={styles.storeTitle}>
              Nossa loja na Lapa
            </h2>
            <p className={styles.storeText}>
              {store.address.street}
              <br />
              {store.address.district}, {store.address.city} - {store.address.state}
            </p>
          </div>
          <div className={styles.storeActions}>
            <a className="btn btn-light" href={store.mapsUrl} target="_blank" rel="noopener noreferrer">
              Como chegar
            </a>
            <a className={`btn ${styles.btnGhost}`} href={whatsappLink()} target="_blank" rel="noopener noreferrer">
              WhatsApp {store.whatsappDisplay}
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
