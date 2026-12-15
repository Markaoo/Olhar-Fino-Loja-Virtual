"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import styles from "./Spin360.module.css";

/*
 * Giro 360° da armação a partir de fotos reais tiradas em volta dela
 * (frente, diagonal, lado, por dentro, outro lado). Arrastar gira; entre
 * uma foto e a próxima as duas se misturam, para o movimento ficar contínuo.
 * Ao aparecer na tela dá uma volta sozinho, uma vez, para mostrar que gira.
 */

export interface SpinColor {
  id: string;
  name: string;
  swatch: string;
  swatchBg: string;
  frames: string[];
}

const ANGLE_LABELS = ["Frente", "Diagonal", "Lateral", "Por dentro", "Outra lateral"];
const label = (frames: string[], i: number) =>
  frames.length === 5 ? ANGLE_LABELS[i] : i === 0 ? "Frente" : `Ângulo ${i + 1} de ${frames.length}`;

const wrap = (v: number, n: number) => ((v % n) + n) % n;

export function Spin360({ colors, alt }: { colors: SpinColor[]; alt: string }) {
  const [colorIdx, setColorIdx] = useState(0);
  const frames = colors[colorIdx].frames;
  const n = frames.length;
  const [pos, setPos] = useState(0);
  const posRef = useRef(0);
  const anim = useRef<number | null>(null);
  const drag = useRef<{ x: number; start: number; moved: boolean } | null>(null);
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
        const e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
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
        setTimeout(() => !touched.current && animateTo(posRef.current + n, 900 * n), 500);
      },
      { threshold: 0.6 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [animateTo, n]);

  useEffect(() => stop, []);

  const width = () => box.current?.getBoundingClientRect().width ?? 400;

  const onDown = (e: React.PointerEvent) => {
    touched.current = true;
    stop();
    drag.current = { x: e.clientX, start: posRef.current, moved: false };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    if (Math.abs(dx) > 3) d.moved = true;
    // arrastar a largura toda = uma volta completa
    set(d.start - (dx / width()) * n);
  };
  const onUp = () => {
    if (!drag.current) return;
    drag.current = null;
    animateTo(Math.round(posRef.current), 260);
  };

  const go = (delta: number) => {
    touched.current = true;
    animateTo(Math.round(posRef.current) + delta, 420);
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowRight") go(1);
    else if (e.key === "ArrowLeft") go(-1);
    else return;
    e.preventDefault();
  };

  const current = Math.round(wrap(pos, n)) % n;

  return (
    <div className={styles.wrap}>
      <div
        ref={box}
        className={styles.viewer}
        role="group"
        aria-roledescription="visualizador 360 graus"
        aria-label={`${alt}. Use as setas para girar. Vista atual: ${label(frames, current)}`}
        tabIndex={0}
        onKeyDown={onKey}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
      >
        {frames.map((src, i) => {
          // a foto de baixo fica inteira; a próxima aparece por cima, aos poucos
          const p = wrap(pos, n);
          const base = Math.floor(p) % n;
          const next = (base + 1) % n;
          const opacity = i === base ? 1 : i === next ? p - Math.floor(p) : 0;
          return (
            <Image
              key={src}
              src={src}
              alt=""
              fill
              sizes="(max-width: 980px) 85vw, 440px"
              draggable={false}
              className={styles.frame}
              style={{ opacity, zIndex: i === base ? 1 : 2 }}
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
        <span className={styles.hint} aria-hidden="true">Arraste para girar</span>
      </div>

      <div className={styles.controls}>
        <button type="button" className={styles.arrow} onClick={() => go(-1)} aria-label="Girar para a esquerda">
          ‹
        </button>
        <ol className={styles.dots} aria-hidden="true">
          {frames.map((src, i) => (
            <li key={src} className={i === current ? styles.dotOn : undefined} />
          ))}
        </ol>
        <span className={styles.angle} aria-live="polite">{label(frames, current)}</span>
        <button type="button" className={styles.arrow} onClick={() => go(1)} aria-label="Girar para a direita">
          ›
        </button>
      </div>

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
                setColorIdx(i);
                set(0);
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
