"use client";

import { useId, useState } from "react";
import styles from "./LensGuide.module.css";

/*
 * Espessura aproximada da lente por índice de refração, para um grau escolhido.
 * Fórmula de lente fina: sagitta ≈ h² · |P| / (2000 · (n − 1)), em mm,
 * com h = metade da largura da lente. É uma ilustração: a espessura real
 * depende da armação, do centro óptico e da receita completa.
 */

// Ilustração das três lentes da loja (Basic, Plus e Premium), com índices típicos de cada nível.
const INDICES = [
  { n: 1.5, name: "Basic", center: 1.8 },
  { n: 1.6, name: "Plus · fina", center: 1.4 },
  { n: 1.67, name: "Premium · superfina", center: 1.3 },
];
const HALF_WIDTH = 26; // lente de ~52 mm
const MIN_EDGE = 1;

function thickness(power: number, n: number, center: number) {
  const sag = (HALF_WIDTH ** 2 * Math.abs(power)) / (2000 * (n - 1));
  return power < 0 ? { edge: center + sag, middle: center } : { edge: MIN_EDGE, middle: MIN_EDGE + sag };
}

const fmt = (v: number) => v.toFixed(1).replace(".", ",");
const fmtPower = (p: number) => (p > 0 ? "+" : p < 0 ? "−" : "") + Math.abs(p).toFixed(2).replace(".", ",");

function suggestion(power: number) {
  const a = Math.abs(power);
  if (a <= 2) return { label: "Para esse grau, a Basic já resolve bem.", best: 1.5 };
  if (a <= 4) return { label: "Para esse grau, a Plus deixa a lente bem mais fina e discreta.", best: 1.6 };
  return { label: "Grau mais alto: a Premium é a mais fina e já vem com tratamento.", best: 1.67 };
}

/** Corte da lente: bordas com meia-espessura e, centro com m. Serve para lente negativa e positiva. */
function LensShape({ edge, middle, highlight }: { edge: number; middle: number; highlight: boolean }) {
  const W = 120;
  const scale = 7; // px por mm
  const e = (edge * scale) / 2;
  const m = (middle * scale) / 2;
  const cy = 60;
  // Ponto de controle da curva quadrática para ela passar pelo centro (W/2, cy ± m).
  const d = `M0 ${cy - e} Q${W / 2} ${cy - 2 * m + e} ${W} ${cy - e} L${W} ${cy + e} Q${W / 2} ${cy + 2 * m - e} 0 ${cy + e} Z`;
  return (
    <svg viewBox={`-4 0 ${W + 8} 120`} className={styles.lensSvg} aria-hidden="true">
      <defs>
        <linearGradient id={`g-${highlight}`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor={highlight ? "#c9dbe0" : "#dfe8ea"} />
          <stop offset="1" stopColor={highlight ? "#9fbcc4" : "#c5d3d6"} />
        </linearGradient>
      </defs>
      <path d={d} fill={`url(#g-${highlight})`} stroke={highlight ? "#4a1f2d" : "#8a9a9d"} strokeWidth="1.5" />
    </svg>
  );
}

export function ThicknessVisualizer({ compact = false }: { compact?: boolean }) {
  const id = useId();
  const [power, setPower] = useState(-4);
  const s = suggestion(power);
  const base = thickness(power, INDICES[0].n, INDICES[0].center);
  const baseMax = Math.max(base.edge, base.middle);

  return (
    <div className={styles.tool} data-compact={compact}>
      <label htmlFor={id} className={styles.sliderLabel}>
        <span>Grau (esférico)</span>
        <strong>{fmtPower(power)}</strong>
      </label>
      <input
        id={id}
        type="range"
        min={-10}
        max={6}
        step={0.25}
        value={power}
        onChange={(e) => setPower(Number(e.target.value))}
        className={styles.slider}
        aria-valuetext={`${fmtPower(power)} dioptrias`}
      />
      <div className={styles.scale} aria-hidden="true">
        <span>−10 (miopia)</span>
        <span>0</span>
        <span>+6 (hipermetropia)</span>
      </div>

      <ul className={styles.lenses}>
        {INDICES.map((idx) => {
          const t = thickness(power, idx.n, idx.center);
          const max = Math.max(t.edge, t.middle);
          const thinner = Math.round((1 - max / baseMax) * 100);
          const highlight = idx.n === s.best;
          return (
            <li key={idx.n} data-highlight={highlight}>
              <LensShape edge={t.edge} middle={t.middle} highlight={highlight} />
              <p className={styles.lensName}>
                {idx.name} <span>{idx.n.toFixed(2).replace(".", ",")}</span>
              </p>
              <p className={styles.lensValue}>
                {fmt(max)} mm {power < 0 ? "na borda" : power > 0 ? "no centro" : ""}
              </p>
              {thinner > 0 && <p className={styles.lensGain}>{thinner}% mais fina</p>}
            </li>
          );
        })}
      </ul>
      <p className={styles.suggestion} aria-live="polite">
        {power === 0 ? "Sem grau esférico: qualquer lente fica fina." : s.label}
      </p>
      {!compact && (
        <p className={styles.note}>
          Ilustração aproximada para uma lente de 52 mm. Armações menores e mais redondas deixam a lente ainda mais fina. A equipe confirma o índice
          ideal para a sua receita.
        </p>
      )}
    </div>
  );
}
