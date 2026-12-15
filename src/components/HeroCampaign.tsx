"use client";

import { getImageProps } from "next/image";
import Link from "next/link";
import { useEffect, useState, type CSSProperties } from "react";
import styles from "./HeroCampaign.module.css";

/*
 * Abertura da home com as fotos de campanha (ambiente, não são foto de produto).
 * Cada foto tem duas versões: larga para o computador (pessoa à direita, espaço
 * livre à esquerda para o texto) e 4:5 para o celular. O navegador baixa só a
 * versão da tela. Troca sozinha a cada 6 s; para quando a pessoa prefere menos movimento.
 */
export type HeroSlide = { desktop: string; mobile: string; alt: string; position?: string };

const DESKTOP_MEDIA = "(min-width: 860px)";

function SlidePicture({ slide, priority, alt }: { slide: HeroSlide; priority: boolean; alt: string }) {
  const common = { alt, priority, fill: true, sizes: "100vw" } as const;
  const { props: desktop } = getImageProps({ ...common, src: slide.desktop });
  const { props: mobile } = getImageProps({ ...common, src: slide.mobile });
  return (
    <picture>
      <source media={DESKTOP_MEDIA} srcSet={desktop.srcSet} sizes={desktop.sizes} />
      {/* eslint-disable-next-line jsx-a11y/alt-text -- alt vem nas props do getImageProps */}
      <img {...mobile} style={{ ...mobile.style, "--pos": slide.position ?? "80% 40%" } as CSSProperties} />
    </picture>
  );
}

export function HeroCampaign({ slides }: { slides: HeroSlide[] }) {
  const [current, setCurrent] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || slides.length < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setTimeout(() => setCurrent((c) => (c + 1) % slides.length), 6500);
    return () => window.clearTimeout(id);
  }, [current, paused, slides.length]);

  return (
    <section className={`tema-fixo ${styles.hero}`} aria-labelledby="campanha-titulo" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <div className={styles.media}>
        {slides.map((s, i) => (
          <div key={s.desktop} className={styles.slide} data-active={i === current} aria-hidden={i !== current}>
            <SlidePicture slide={s} priority={i === 0} alt={i === current ? s.alt : ""} />
          </div>
        ))}
        <div className={styles.shade} aria-hidden="true" />
      </div>

      <div className={`container ${styles.content}`}>
        <h1 id="campanha-titulo" className="visually-hidden">
          Óticas Olhar Fino: óculos de grau e de sol com lentes montadas pela nossa equipe
        </h1>
        <p className={styles.kicker}>Óticas Olhar Fino · Lapa, São Paulo</p>
        <p className={styles.slogan}>
          A elegância
          <br />
          começa no <em>olhar.</em>
        </p>
        <p className={styles.lead}>Armação, lentes com o seu grau e entrega em casa, com frete grátis.</p>
        <div className={styles.buttons}>
          <Link href="/catalogo" className={`btn ${styles.primary}`}>
            Ver armações
          </Link>
          <Link href="/provador" className={`btn ${styles.ghost}`}>
            Provar no rosto
          </Link>
        </div>
        {slides.length > 1 && (
          <div className={styles.dots} role="group" aria-label="Fotos da abertura">
            {slides.map((s, i) => (
              <button key={s.desktop} type="button" aria-label={`Ver foto ${i + 1} de ${slides.length}`} aria-pressed={i === current} onClick={() => setCurrent(i)}>
                <span />
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
