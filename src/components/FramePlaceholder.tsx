import type { FrameShape } from "@/lib/catalog";
import styles from "./FramePlaceholder.module.css";

/*
 * Marcador de lugar enquanto não há fotos reais das armações.
 * É só um contorno do formato, com o aviso "foto em breve": não representa o produto.
 */
const lens: Record<FrameShape, string> = {
  redondo: "M0 0 m-26 0 a26 26 0 1 0 52 0 a26 26 0 1 0 -52 0",
  quadrado: "M-26 -24 h52 a6 6 0 0 1 6 6 v38 a6 6 0 0 1 -6 6 h-52 a6 6 0 0 1 -6 -6 v-38 a6 6 0 0 1 6 -6 z",
  retangular: "M-30 -17 h60 a7 7 0 0 1 7 7 v22 a10 10 0 0 1 -10 10 h-54 a10 10 0 0 1 -10 -10 v-22 a7 7 0 0 1 7 -7 z",
  gatinho: "M-34 -24 Q-10 -18 22 -18 Q32 -16 30 -2 Q28 20 4 24 Q-20 26 -28 6 Q-32 -6 -34 -24 Z",
  oval: "M0 0 m-32 0 a32 20 0 1 0 64 0 a32 20 0 1 0 -64 0",
};

/** Só o contorno do formato (ícone dos atalhos "compre pelo formato"). */
export function FrameOutline({ shape, className }: { shape: FrameShape; className?: string }) {
  const d = lens[shape];
  return (
    <svg viewBox="-120 -40 240 80" className={className} aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round">
        <path d={d} transform="translate(-48 0)" />
        <path d={d} transform="translate(48 0) scale(-1 1)" />
        <path d="M-14 -6 q14 -10 28 0" />
      </g>
    </svg>
  );
}

export function FramePlaceholder({ shape, color = "#76523D", label }: { shape: FrameShape; color?: string; label?: string }) {
  const d = lens[shape];
  return (
    <div className={styles.box}>
      <svg viewBox="-120 -50 240 100" className={styles.svg} role="img" aria-label={label ?? `Contorno de armação ${shape}`}>
        <g fill="none" stroke={color} strokeWidth="4" strokeLinejoin="round">
          <path d={d} transform="translate(-48 0)" />
          <path d={d} transform="translate(48 0) scale(-1 1)" />
          <path d="M-14 -6 q14 -10 28 0" />
          <path d="M-82 -14 l-30 -4" />
          <path d="M82 -14 l30 -4" />
        </g>
      </svg>
      <span className={styles.note}>foto em breve</span>
    </div>
  );
}
