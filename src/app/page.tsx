import Link from "next/link";
import Image, { getImageProps } from "next/image";
import { FrameOutline } from "@/components/FramePlaceholder";
import { ProductCard } from "@/components/ProductCard";
import { TrustStrip } from "@/components/TrustStrip";
import { FRAME_SHAPES, type FrameShape } from "@/lib/catalog";
import { getCatalog } from "@/lib/catalog-server";
import { store, whatsappLink } from "@/lib/store";
import { getTryOnAsset, hasTryOn } from "@/lib/tryon";
import styles from "./page.module.css";

const shapeLabel: Record<FrameShape, string> = {
  gatinho: "Gatinho",
  quadrado: "Quadrado",
  retangular: "Retangular",
  redondo: "Redondo",
  oval: "Oval",
};

/* Tipos de lente, em linguagem de balcão. Detalhes e preços ficam no fluxo de lentes. */
const lensTypes = [
  { title: "Visão simples", text: "Para enxergar bem de longe ou de perto. A mais comum para miopia, hipermetropia e astigmatismo.", href: "/lentes#espessura" },
  { title: "Multifocal", text: "Longe, meia distância e perto na mesma lente. Para vista cansada, com adição na receita.", href: "/lentes#multifocal" },
  { title: "Leitura", text: "Grau pronto só para perto, para ler e usar o celular sem trocar de óculos o tempo todo.", href: "/lentes" },
  { title: "Sem grau", text: "Filtro de luz azul e antirreflexo para quem passa o dia em telas e não usa grau.", href: "/lentes#tratamentos" },
];

/* Fotos de campanha (4:5). A segunda aparece ao passar o mouse. */
const categories = [
  {
    label: "Óculos de grau",
    href: "/catalogo?categoria=grau",
    images: ["/campanha/categoria-grau-1.webp", "/campanha/categoria-grau-2.webp"],
  },
  {
    label: "Óculos de sol",
    href: "/catalogo?categoria=sol",
    images: ["/campanha/categoria-sol-1.webp", "/campanha/categoria-sol-2.webp"],
  },
];

const steps = [
  { title: "Escolha a armação", text: "Filtre por formato, material e estilo. Todas as fotos são das armações da loja." },
  { title: "Monte suas lentes", text: "Escolha o tipo, o campo de visão e o tratamento, com simulações para comparar." },
  { title: "Pague com Pix ou cartão", text: "Pagamento pelo Mercado Pago. A receita pode ser digitada ou enviada depois." },
  { title: "Receba em casa", text: "A equipe confere a receita e monta as lentes. Enviamos para todo o Brasil com frete grátis." },
];

const faq = [
  {
    q: "Posso comprar sem ter a receita em mãos?",
    a: "Pode. Escolha mandar a receita depois pelo WhatsApp, com uma foto nítida. A equipe confere antes de fazer as lentes.",
  },
  {
    q: "Qual lente é a certa para o meu grau?",
    a: "Use o guia de lentes: ele mostra a espessura de cada lente para o seu grau. Na dúvida, a gente indica pelo WhatsApp.",
  },
  {
    q: "Vocês entregam fora de São Paulo?",
    a: "Sim, enviamos para todo o Brasil com frete grátis. Quando o pedido sai, você recebe o código de rastreio pelo WhatsApp.",
  },
];

/*
 * Campanha com direção de arte (uma composição por tela), montada a partir
 * das fotos reais do dono (scripts/campanha.py). O otimizador do Next entrega
 * WebP/AVIF na largura da tela, com qualidade alta para manter a nitidez.
 */
const heroCommon = {
  alt: "Marcos sorrindo, com a armação Oceano em azul-marinho, num estúdio de fundo claro.",
  quality: 90,
  sizes: "100vw",
  // Sem "priority": o preload dela não respeita o <source> e baixaria as duas versões no celular.
  loading: "eager" as const,
  fetchPriority: "high" as const,
};
const { props: heroDesktop } = getImageProps({ ...heroCommon, src: "/campanha/olhar-fino-desktop-original.webp", width: 1942, height: 809 });
const {
  props: { srcSet: heroMobileSrcSet },
} = getImageProps({ ...heroCommon, src: "/campanha/olhar-fino-mobile.webp", width: 1122, height: 1402 });

export default async function HomePage() {
  const catalog = await getCatalog();
  const featured = catalog.slice(0, 8);
  const shapes = FRAME_SHAPES.map((shape) => ({ shape, count: catalog.filter((p) => p.shape === shape).length })).filter((s) => s.count > 0);
  const tryOnProduct = catalog.find((p) => hasTryOn(p.slug));
  const tryOnArt = tryOnProduct ? getTryOnAsset(tryOnProduct.slug) : undefined;

  return (
    <>
      <section className={styles.hero} aria-labelledby="campanha-titulo">
        <h1 id="campanha-titulo" className="visually-hidden">
          Óticas Olhar Fino: óculos de grau e de sol com lentes montadas pela nossa equipe
        </h1>
        <div className={styles.heroPhoto}>
          <picture>
            <source media="(max-width: 599px)" srcSet={heroMobileSrcSet} sizes="100vw" width={1122} height={1402} />
            {/* eslint-disable-next-line @next/next/no-img-element -- props vêm do getImageProps (otimizado) */}
            <img {...heroDesktop} className={styles.heroArt} />
          </picture>
          <div className={styles.heroCta}>
            <p className={styles.heroLead}>Armação, lentes com o seu grau e entrega em casa, com frete grátis.</p>
            <div className={styles.heroButtons}>
              <Link href="/catalogo" className="btn btn-primary">
                Ver armações
              </Link>
              <Link href="/provador" className={`btn ${styles.heroGhost}`}>
                Provar no rosto
              </Link>
            </div>
          </div>
        </div>
        <div className={`container ${styles.mobileHero}`}>
          <p className={styles.mobileSlogan} aria-hidden="true">
            A elegância começa no olhar.
          </p>
          <p className={styles.mobileLead}>Armação, lentes com o seu grau e entrega em casa, com frete grátis.</p>
          <div className={styles.heroButtons}>
            <Link href="/catalogo" className="btn btn-primary">
              Ver armações
            </Link>
            <Link href="/provador" className="btn btn-outline">
              Provar no rosto
            </Link>
          </div>
        </div>
      </section>

      <TrustStrip />

      <section className={`container ${styles.categoriesSection}`} aria-labelledby="categorias">
        <h2 id="categorias" className="visually-hidden">
          Categorias
        </h2>
        <ul className={styles.categories} data-reveal-stagger>
          {categories.map((c) => (
            <li key={c.href}>
              <Link href={c.href} className={styles.category}>
                <span className={styles.categoryPhoto}>
                  {c.images.map((src) => (
                    <Image key={src} src={src} alt="" fill sizes="(max-width: 1179px) 50vw, 580px" />
                  ))}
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

      {shapes.length > 1 && (
        <section className={`container ${styles.shapesSection}`} aria-labelledby="formatos">
          <div className={styles.sectionHead} data-reveal>
            <div>
              <span className="eyebrow">Compre pelo formato</span>
              <h2 id="formatos">Qual armação combina com você?</h2>
            </div>
          </div>
          <ul className={styles.shapes} data-reveal-stagger>
            {shapes.map(({ shape, count }) => (
              <li key={shape}>
                <Link href={`/catalogo?formato=${shape}`} className={styles.shape}>
                  <FrameOutline shape={shape} className={styles.shapeIcon} />
                  <span className={styles.shapeName}>{shapeLabel[shape]}</span>
                  <span className={styles.shapeCount}>
                    {count} {count === 1 ? "modelo" : "modelos"}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="container section" aria-labelledby="destaques">
        <div className={styles.sectionHead} data-reveal>
          <div>
            <span className="eyebrow">Vitrine</span>
            <h2 id="destaques">Armações da loja</h2>
          </div>
          <Link href="/catalogo" className="btn btn-outline">
            Ver todas{catalog.length > featured.length ? ` (${catalog.length})` : ""}
          </Link>
        </div>
        <div className="product-grid" data-reveal-stagger>
          {featured.map((product) => (
            <ProductCard key={product.slug} product={product} />
          ))}
        </div>
      </section>

      {tryOnProduct && tryOnArt && (
        <section className={styles.tryOnBand} aria-labelledby="provador-titulo">
          <div className={`container ${styles.tryOnGrid}`} data-reveal-stagger>
            <div className={styles.tryOnArt}>
              <Image src={tryOnArt.src} alt={`Armação ${tryOnProduct.name}, recortada para o provador virtual`} width={tryOnArt.width} height={tryOnArt.height} sizes="(max-width: 859px) 80vw, 460px" />
            </div>
            <div>
              <span className="eyebrow">Provador virtual</span>
              <h2 id="provador-titulo">Veja no seu rosto antes de comprar</h2>
              <p className="muted">
                Abra a câmera ou envie uma foto e troque de armação na hora. A imagem é processada no seu aparelho e não é enviada para ninguém.
              </p>
              <Link href="/provador" className="btn btn-primary">
                Abrir o provador
              </Link>
            </div>
          </div>
        </section>
      )}

      <section className="container section" aria-labelledby="lentes-titulo">
        <div className={styles.sectionHead} data-reveal>
          <div>
            <span className="eyebrow">Lentes</span>
            <h2 id="lentes-titulo">A lente certa para a sua receita</h2>
          </div>
          <Link href="/lentes" className="btn btn-outline">
            Guia interativo de lentes
          </Link>
        </div>
        <ul className={styles.lensGrid} data-reveal-stagger>
          {lensTypes.map((lens) => (
            <li key={lens.title}>
              <Link href={lens.href} className={styles.lensCard}>
                <h3>{lens.title}</h3>
                <p className="muted">{lens.text}</p>
                <span className={styles.lensMore}>Saiba mais</span>
              </Link>
            </li>
          ))}
        </ul>
        <p className={`muted ${styles.lensNote}`}>Toda receita é conferida pela equipe antes de as lentes serem feitas. Na dúvida sobre qual escolher, fale com a gente no WhatsApp.</p>
      </section>

      <section id="como-funciona" className={styles.howBand} aria-labelledby="como-funciona-titulo">
        <div className="container section">
          <div data-reveal>
            <span className="eyebrow">Como funciona</span>
            <h2 id="como-funciona-titulo">Do site ao seu rosto</h2>
          </div>
          <ol className={styles.steps} data-reveal-stagger>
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
        <div className={styles.faqGrid} data-reveal-stagger>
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

      <section id="loja" className={`tema-fixo ${styles.storeBand}`} aria-labelledby="loja-titulo">
        <div className={`container ${styles.storeGrid}`} data-reveal-stagger>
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
