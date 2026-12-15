"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import styles from "./Spin360.module.css";

/*
 * Giro 360° da armação a partir de fotos reais tiradas em volta dela
 * (frente, diagonal, lado, por dentro, outro lado).
 *
 * - Arrastar gira, com embalo ao soltar; setas do teclado e miniaturas também.
 * - Entre uma foto e a próxima a imagem desliza e vira um pouco (efeito de
 *   prato giratório), em vez de só misturar as duas.
 * - Lupa: duplo clique (ou o botão) amplia a vista atual; mover o dedo ou o
 *   mouse percorre os detalhes.
 * - Cada vista mostra a medida que dá para conferir nela.
 * Ao aparecer na tela dá uma volta sozinho, uma vez, para mostrar que gira.
 */

export interface SpinColor {
  id: string;
  name: string;
  swatch: string;
  swatchBg: string;
  frames: string[];
}

type Measures = { lens: number; bridge: number; temple: number } | null;

const ANGLES: Record<number, string[]> = {
  3: ["Frente", "Diagonal", "Lateral"],
  5: ["Frente", "Diagonal", "Lateral", "Por dentro", "Outra lateral"],
};
const angleName = (n: number, i: number) => ANGLES[n]?.[i] ?? (i === 0 ? "Frente" : `Ângulo ${i + 1}`);

function angleNote(name: string, m: Measures): string {
  switch (name) {
    case "Frente":
      return m ? `Lente de ${m.lens} mm e ponte de ${m.bridge} mm.` : "O desenho da armação como os outros vão ver.";
    case "Diagonal":
      return "Como a frente encontra as hastes e o volume da armação.";
    case "Lateral":
    case "Outra lateral":
      return m ? `Haste de ${m.temple} mm, do encaixe até a ponta.` : "O perfil da haste, do encaixe até a ponta.";
    case "Por dentro":
      return "O lado que encosta no rosto: acabamento e apoio no nariz.";
    default:
      return "Arraste para ver a armação de outro ângulo.";
  }
}

const wrap = (v: number, n: number) => ((v % n) + n) % n;
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export function Spin360({
  colors,
  alt,
  measurements = null,
  children,
}: {
  colors: SpinColor[];
  alt: string;
  measurements?: Measures;
  /** Título e texto que abrem a coluna de informações. */
  children?: React.ReactNode;
}) {
  const [colorIdx, setColorIdx] = useState(0);
  const frames = colors[colorIdx].frames;
  const n = frames.length;
  const [pos, setPos] = useState(0);
  const [zoom, setZoom] = useState<{ x: number; y: number } | null>(null);
  const posRef = useRef(0);
  const anim = useRef<number | null>(null);
  const drag = useRef<{ x: number; start: number; lastX: number; lastT: number; v: number } | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const touched = useRef(false);

  const set = useCallback((v: number) => {
    posRef.current = v;
    setPos(v);
  }, []);

  const stop = () => {
    if (anim.current) cancelAnimationFrame(anim.current);
    anim.current = null;
  };

  /** Anima de onde está até `to`, com saída suave. */
  const animateTo = useCallback(
    (to: number, ms: number) => {
      stop();
      const from = posRef.current;
      const t0 = performance.now();
      const step = (t: number) => {
        const k = Math.min(1, (t - t0) / ms);
        const e = 1 - (1 - k) ** 3;
        set(from + (to - from) * e);
        anim.current = k < 1 ? requestAnimationFrame(step) : null;
      };
      anim.current = requestAnimationFrame(step);
    },
    [set],
  );

  // Uma volta sozinho quando aparece (se a pessoa não pediu menos movimento).
  useEffect(() => {
    const el = box.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || touched.current) return;
        io.disconnect();
        setTimeout(() => !touched.current && animateTo(posRef.current + n, 1100 * n), 400);
      },
      { threshold: 0.6 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [animateTo, n]);

  useEffect(() => stop, []);

  const width = () => box.current?.getBoundingClientRect().width ?? 400;
  const current = Math.round(wrap(pos, n)) % n;

  const zoomAt = (e: React.PointerEvent | React.MouseEvent) => {
    const r = box.current!.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 };
  };

  const onDown = (e: React.PointerEvent) => {
    touched.current = true;
    stop();
    if (zoom) return;
    drag.current = { x: e.clientX, start: posRef.current, lastX: e.clientX, lastT: performance.now(), v: 0 };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onMove = (e: React.PointerEvent) => {
    if (zoom) {
      setZoom(zoomAt(e));
      return;
    }
    const d = drag.current;
    if (!d) return;
    const now = performance.now();
    const w = width();
    // arrastar a largura toda = uma volta completa
    set(d.start - ((e.clientX - d.x) / w) * n);
    const dt = Math.max(1, now - d.lastT);
    d.v = 0.7 * d.v + 0.3 * (-((e.clientX - d.lastX) / w) * n / dt);
    d.lastX = e.clientX;
    d.lastT = now;
  };
  const onUp = () => {
    const d = drag.current;
    if (!d) return;
    drag.current = null;
    // embalo: segue um pouco na direção do gesto e para numa foto inteira
    const fling = Math.max(-1.5, Math.min(1.5, d.v * 280));
    const target = Math.round(posRef.current + fling);
    animateTo(target, 320 + Math.abs(target - posRef.current) * 260);
  };

  const goTo = (target: number) => {
    touched.current = true;
    setZoom(null);
    animateTo(target, 460 + Math.abs(target - posRef.current) * 140);
  };
  const go = (delta: number) => goTo(Math.round(posRef.current) + delta);
  /** Leva até a vista `i` pelo caminho mais curto. */
  const show = (i: number) => {
    const base = Math.round(posRef.current);
    let d = wrap(i - base, n);
    if (d > n / 2) d -= n;
    goTo(base + d);
  };

  const toggleZoom = (at?: { x: number; y: number }) => {
    touched.current = true;
    stop();
    if (zoom) {
      setZoom(null);
      return;
    }
    set(Math.round(posRef.current));
    setZoom(at ?? { x: 50, y: 50 });
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowRight") go(1);
    else if (e.key === "ArrowLeft") go(-1);
    else if (e.key === "Escape" && zoom) setZoom(null);
    else return;
    e.preventDefault();
  };

  const p = wrap(pos, n);
  const base = Math.floor(p) % n;
  const next = (base + 1) % n;
  const f = p - Math.floor(p);
  const name = angleName(n, current);

  return (
    <div className={styles.wrap}>
      <div
        ref={box}
        className={`${styles.viewer} ${zoom ? styles.zoomed : ""}`}
        role="group"
        aria-roledescription="visualizador 360 graus"
        aria-label={`${alt}. Use as setas para girar. Vista atual: ${name}`}
        tabIndex={0}
        onKeyDown={onKey}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        onDoubleClick={(e) => toggleZoom(zoomAt(e))}
      >
        <div className={styles.floor} aria-hidden="true" />
        {frames.map((src, i) => {
          let style: React.CSSProperties;
          if (zoom) {
            style = i === current ? { opacity: 1, zIndex: 2, transform: "scale(2.3)", transformOrigin: `${zoom.x}% ${zoom.y}%` } : { opacity: 0 };
          } else if (i === base) {
            // a vista atual sai deslizando e virando, como num prato giratório
            style = { opacity: 1, zIndex: 1, transform: `perspective(1400px) translateX(${-f * 7}%) rotateY(${f * 14}deg) scale(${1 - f * 0.04})` };
          } else if (i === next && f > 0) {
            const k = smooth(0.18, 0.82, f);
            style = { opacity: k, zIndex: 2, transform: `perspective(1400px) translateX(${(1 - f) * 7}%) rotateY(${-(1 - f) * 14}deg) scale(${0.96 + f * 0.04})` };
          } else {
            style = { opacity: 0 };
          }
          return (
            <Image
              key={src}
              src={src}
              alt=""
              fill
              sizes="(max-width: 980px) 92vw, 620px"
              quality={88}
              draggable={false}
              className={styles.frame}
              style={style}
              priority={i === 0}
            />
          );
        })}
        <span className={styles.badge} aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 12c0 2.2 4 4 9 4s9-1.8 9-4-4-4-9-4" />
            <path d="M9.5 18.5L12 16l-2.5-2.5" />
          </svg>
          360°
        </span>
        <button
          type="button"
          className={styles.zoomBtn}
          onClick={(e) => {
            e.stopPropagation();
            toggleZoom();
          }}
          onPointerDown={(e) => e.stopPropagation()}
          aria-pressed={!!zoom}
          aria-label={zoom ? "Sair da lupa" : "Ampliar com a lupa"}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
            <circle cx="10.5" cy="10.5" r="6" />
            <path d="M15 15l5 5" />
            {zoom ? <path d="M8 10.5h5" /> : <path d="M8 10.5h5 M10.5 8v5" />}
          </svg>
        </button>
        <span className={styles.hint} aria-hidden="true">
          {zoom ? "Mova para ver os detalhes · toque duas vezes para sair" : "Arraste para girar · toque duas vezes para ampliar"}
        </span>
      </div>

      <div className={styles.info}>
        {children}
        <div className={styles.angleRow}>
          <button type="button" className={styles.arrow} onClick={() => go(-1)} aria-label="Girar para a esquerda">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M15 5l-7 7 7 7" />
            </svg>
          </button>
          <div className={styles.angleText} aria-live="polite">
            <strong>{name}</strong>
            <span>{angleNote(name, measurements)}</span>
          </div>
          <button type="button" className={styles.arrow} onClick={() => go(1)} aria-label="Girar para a direita">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>

        <ol className={styles.thumbs} aria-label="Vistas da armação">
          {frames.map((src, i) => (
            <li key={src}>
              <button type="button" className={styles.thumb} aria-current={i === current} aria-label={angleName(n, i)} onClick={() => show(i)}>
                <Image src={src} alt="" fill sizes="72px" quality={60} draggable={false} />
              </button>
            </li>
          ))}
        </ol>

        {colors.length > 1 && (
          <div className={styles.colors} role="radiogroup" aria-label="Cor no giro 360°">
            {colors.map((c, i) => (
              <button
                key={c.id}
                type="button"
                role="radio"
                aria-checked={i === colorIdx}
                aria-label={c.name}
                title={c.name}
                className={styles.swatch}
                style={{ background: c.swatchBg, borderColor: c.swatch }}
                onClick={() => {
                  touched.current = true;
                  stop();
                  setZoom(null);
                  setColorIdx(i);
                  set(0);
                }}
              />
            ))}
            <span className={styles.colorName}>{colors[colorIdx].name}</span>
          </div>
        )}
      </div>
    </div>
  );
}
