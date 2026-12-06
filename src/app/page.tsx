import Link from "next/link";
import Image from "next/image";
import { ClarityScene } from "@/components/art/Scenes";
import { ProductCard } from "@/components/ProductCard";
import { TrustStrip } from "@/components/TrustStrip";
import { products } from "@/lib/catalog";
import { store, whatsappLink } from "@/lib/store";
import styles from "./page.module.css";

/* Fotos reais das armações da loja. */
const categories = [
  { label: "Óculos de grau", href: "/catalogo?categoria=grau", image: "/produtos/aurora-1.jpg" },
  { label: "Óculos de sol", href: "/catalogo?categoria=sol", image: "/produtos/jundiai-1.jpg" },
  { label: "Gatinho", href: "/catalogo?formato=gatinho", image: "/produtos/pompeia-1.jpg" },
  { label: "Quadrados", href: "/catalogo?formato=quadrado", image: "/produtos/anastacio-1.jpg" },
];

const steps = [
  { title: "Escolha a armação", text: "Filtre por formato, material e estilo. Todas as fotos são das armações da loja." },
  { title: "Monte suas lentes", text: "Escolha o tipo, o campo de visão e o tratamento, com simulações para comparar." },
  { title: "Pague com Pix ou cartão", text: "Pagamento pelo Mercado Pago. A receita pode ser digitada ou enviada depois." },
  { title: "Receba em casa ou retire", text: "A equipe confere a receita e monta as lentes. Enviamos para todo o Brasil, ou retire na Lapa com ajuste no rosto." },
];

const faq = [
  {
    q: "Posso comprar sem ter a receita em mãos?",
    a: "Pode. Escolha mandar a receita depois: pelo WhatsApp, com uma foto nítida, ou levando na loja. A equipe confere antes de fazer as lentes.",
  },
  {
    q: "Qual lente é a certa para o meu grau?",
    a: "Use o guia de lentes: ele mostra a espessura de cada lente para o seu grau. Na dúvida, a gente indica pelo WhatsApp.",
  },
  {
    q: "Vocês entregam fora de São Paulo?",
    a: "Sim, entregamos para todo o Brasil. O frete é combinado pelo WhatsApp depois do pedido. Se preferir, retire na loja da Lapa e a equipe ajusta a armação no seu rosto sem custo.",
  },
];

export default function HomePage() {
  const featured = products.slice(0, 4);

  return (
    <>
      <section className={styles.hero} aria-labelledby="campanha-titulo">
        <h1 id="campanha-titulo" className="visually-hidden">Olhar Fino — A elegância começa no olhar.</h1>
        <div className={styles.heroPhoto}>
          <picture>
            <source
              media="(max-width: 599px)"
              srcSet="/campanha/olhar-fino-mobile.webp"
              width={1122}
              height={1402}
            />
            <Image
              src="/campanha/olhar-fino-desktop-original.webp"
              alt="Marcos com armação de acetato cinza translúcido, em um jardim com luz natural."
              width={1942}
              height={809}
              unoptimized
              loading="eager"
              fetchPriority="high"
              className={styles.heroArt}
            />
          </picture>
        </div>
        <div className={`container ${styles.heroInner}`}>
          <div className={styles.heroCopy}>
            <span className="eyebrow">Ótica na Lapa · Entrega para todo o Brasil</span>
            <p className={styles.mobileSlogan} aria-hidden="true">A elegância começa no olhar.</p>
            <p className={styles.heroText}>
              Armações de grau e óculos de sol escolhidos a dedo, lentes montadas por quem entende e o cuidado de ótica de bairro, agora também online.
            </p>
            <div className={styles.heroActions}>
              <Link href="/catalogo" className="btn btn-primary">
                Ver armações
              </Link>
              <Link href="/lentes" className="btn btn-outline">
                Guia de lentes
              </Link>
            </div>
          </div>
        </div>
      </section>

      <TrustStrip />

      <section className={`container ${styles.categoriesSection}`} aria-labelledby="categorias">
        <h2 id="categorias" className="visually-hidden">
          Categorias
        </h2>
        <ul className={styles.categories}>
          {categories.map((c) => (
            <li key={c.href}>
              <Link href={c.href} className={styles.category}>
                <span className={styles.categoryPhoto}>
                  <Image src={c.image} alt="" fill sizes="(max-width: 899px) 50vw, 270px" />
                </span>
                <span className={styles.categoryLabel}>
                  {c.label}
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M5 12h14M13 6l6 6-6 6" />
                  </svg>
                </span>
              </Link>
            </li>
          ))}
        </ul>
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

      <section className="container section" aria-labelledby="guia">
        <div className={styles.guide}>
          <div className={styles.guideArt}>
            <ClarityScene className={styles.guideSvg} />
          </div>
          <div className={styles.guideCopy}>
            <span className="eyebrow">Guia de lentes</span>
            <h2 id="guia">Entenda a lente antes de comprar</h2>
            <p className="muted">
              Arraste o grau e veja quanto cada lente afina. Compare os campos de visão do multifocal, simule antirreflexo, filtro de luz azul e
              fotossensível e aprenda a ler a sua receita.
            </p>
            <ul className={styles.guideList}>
              <li>Espessura da lente para o seu grau</li>
              <li>Zonas de visão do multifocal</li>
              <li>Simulador de tratamentos</li>
              <li>Receita explicada campo a campo</li>
            </ul>
            <Link href="/lentes" className="btn btn-primary">
              Abrir o guia interativo
            </Link>
          </div>
        </div>
      </section>

      <section id="como-funciona" className={styles.howBand} aria-labelledby="como-funciona-titulo">
        <div className="container section">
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
        </div>
      </section>

      <section className="container section" aria-labelledby="duvidas-titulo">
        <div className={styles.faqGrid}>
          <div>
            <span className="eyebrow">Dúvidas</span>
            <h2 id="duvidas-titulo">Perguntas frequentes</h2>
            <p className="muted">Não achou o que procurava? A equipe responde no WhatsApp.</p>
            <Link href="/duvidas" className="btn btn-outline">
              Ver todas as dúvidas
            </Link>
          </div>
          <div className={styles.faqList}>
            {faq.map((item) => (
              <details key={item.q} className={styles.faqItem}>
                <summary>{item.q}</summary>
                <p>{item.a}</p>
              </details>
            ))}
          </div>
        </div>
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
