"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import styles from "./HeroCampaign.module.css";

/*
 * Abertura da home com as fotos de campanha (ambiente, não são foto de produto).
 * As fotos largas têm a pessoa à direita e espaço livre à esquerda para o texto.
 * Troca sozinha a cada 6 s; para quando a pessoa prefere menos movimento.
 */
export type HeroSlide = { src: string; alt: string; position: string };

export function HeroCampaign({ slides }: { slides: HeroSlide[] }) {
  const [current, setCurrent] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || slides.length < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setTimeout(() => setCurrent((c) => (c + 1) % slides.length), 6000);
    return () => window.clearTimeout(id);
  }, [current, paused, slides.length]);

  return (
    <section className={`tema-fixo ${styles.hero}`} aria-labelledby="campanha-titulo" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <div className={styles.media}>
        {slides.map((s, i) => (
          <div key={s.src} className={styles.slide} data-active={i === current} aria-hidden={i !== current}>
            <Image src={s.src} alt={i === current ? s.alt : ""} fill priority={i === 0} sizes="100vw" style={{ objectPosition: s.position }} />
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
              <button key={s.src} type="button" aria-label={`Ver foto ${i + 1} de ${slides.length}`} aria-pressed={i === current} onClick={() => setCurrent(i)}>
                <span />
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
