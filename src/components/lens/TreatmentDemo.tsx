"use client";

import { useId, useState } from "react";
import styles from "./LensGuide.module.css";

/*
 * Simulação dos tratamentos de lente sobre uma cena ao ar livre com uma tela:
 * reflexos (antirreflexo), raios de luz azul da tela (filtro) e escurecimento
 * no sol (fotossensível). É uma ilustração, não uma medição.
 */

type Mode = "nenhum" | "antirreflexo" | "luz-azul" | "fotossensivel";

const MODES: { id: Mode; label: string; text: string }[] = [
  { id: "nenhum", label: "Sem tratamento", text: "A lente comum reflete parte da luz: aparecem brilhos na lente, em fotos e nos faróis à noite." },
  { id: "antirreflexo", label: "Antirreflexo", text: "Tira quase todos os reflexos. A lente fica mais transparente, os olhos aparecem nas fotos e a visão noturna fica mais limpa." },
  { id: "luz-azul", label: "Luz azul", text: "Filtra parte da luz azul-violeta das telas e já vem com antirreflexo. Para quem passa horas no computador ou no celular." },
  { id: "fotossensivel", label: "Fotossensível", text: "Escurece sozinha com o sol e clareia em ambientes fechados. Protege contra UVA/UVB e inclui filtro de luz azul e antirreflexo." },
];

export function TreatmentDemo({ compact = false }: { compact?: boolean }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const sliderId = useId();
  const [mode, setMode] = useState<Mode>("nenhum");
  const [sun, setSun] = useState(70);

  const glare = mode === "nenhum" ? 0.85 : 0.08;
  const blueAfter = mode === "luz-azul" || mode === "fotossensivel" ? 0.25 : 1;
  const tint = mode === "fotossensivel" ? (sun / 100) * 0.72 : 0;
  const current = MODES.find((m) => m.id === mode)!;

  return (
    <div className={styles.tool} data-compact={compact}>
      <div className={styles.segmented} role="radiogroup" aria-label="Tratamento da lente">
        {MODES.map((m) => (
          <button key={m.id} type="button" role="radio" aria-checked={mode === m.id} onClick={() => setMode(m.id)}>
            {m.label}
          </button>
        ))}
      </div>

      <svg viewBox="0 0 360 220" className={`tema-fixo ${styles.treatSvg}`} role="img" aria-label={`Simulação: ${current.label}`}>
        <defs>
          <linearGradient id={`sky${uid}`} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="#f4e6d3" />
            <stop offset="1" stopColor="#f7f3ed" />
          </linearGradient>
          <radialGradient id={`sun${uid}`}>
            <stop offset="0" stopColor="#fff6dc" />
            <stop offset="0.5" stopColor="#f6d79b" stopOpacity={0.4 + sun / 200} />
            <stop offset="1" stopColor="#f6d79b" stopOpacity="0" />
          </radialGradient>
          <clipPath id={`lens${uid}`}>
            <circle cx="180" cy="110" r="76" />
          </clipPath>
          <linearGradient id={`glare${uid}`} x1="0" x2="1" y1="0" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity="0.95" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* cena */}
        <rect width="360" height="220" fill={`url(#sky${uid})`} />
        <circle cx="300" cy="44" r={34 + sun / 6} fill={`url(#sun${uid})`} />
        <circle cx="300" cy="44" r="16" fill="#f8dfa6" />
        <path d="M0 150 C 60 120 120 132 180 146 C 240 160 300 128 360 138 L360 220 L0 220 Z" fill="#9aa889" />
        <path d="M0 176 C 80 160 160 170 230 180 C 290 188 330 176 360 172 L360 220 L0 220 Z" fill="#76523d" opacity="0.55" />
        <g transform="translate(286 104)">
          <rect x="-3" y="20" width="6" height="34" fill="#5d4333" />
          <circle cx="0" cy="12" r="22" fill="#6f845f" />
          <circle cx="-12" cy="22" r="14" fill="#62774f" />
        </g>
        {/* tela */}
        <g transform="translate(22 128)">
          <rect width="62" height="42" rx="4" fill="#292524" />
          <rect x="4" y="4" width="54" height="34" rx="2" fill="#7fb4ff" />
          <rect x="22" y="42" width="18" height="6" fill="#292524" />
        </g>
        {/* raios de luz azul: da tela até a lente e depois dela */}
        <g stroke="#3d7bff" strokeWidth="2.2" strokeLinecap="round" strokeDasharray="5 6">
          <path d="M86 140 L118 124" />
          <path d="M86 150 L116 146" />
          <path d="M86 160 L120 168" />
          <g opacity={blueAfter}>
            <path d="M242 112 L330 96" />
            <path d="M246 132 L334 132" />
            <path d="M242 152 L328 168" />
          </g>
        </g>

        {/* o que se vê pela lente */}
        <g clipPath={`url(#lens${uid})`}>
          <rect x="100" y="30" width="160" height="160" fill="#3a2a22" opacity={tint} />
          {(mode === "luz-azul" || mode === "fotossensivel") && <rect x="100" y="30" width="160" height="160" fill="#f0c56a" opacity="0.1" />}
          <g opacity={glare}>
            <path d="M126 70 C 150 44 196 38 226 52 C 196 48 158 56 134 82 Z" fill={`url(#glare${uid})`} />
            <ellipse cx="220" cy="150" rx="18" ry="8" fill="#fff" opacity="0.55" transform="rotate(-30 220 150)" />
            <circle cx="150" cy="96" r="5" fill="#fff" opacity="0.8" />
          </g>
          {mode !== "nenhum" && <path d="M130 74 C 156 52 196 46 222 56" fill="none" stroke="#9fd6b4" strokeWidth="2" opacity="0.35" />}
        </g>
        <circle cx="180" cy="110" r="76" fill="none" stroke="#4a1f2d" strokeWidth="9" />
        <circle cx="180" cy="110" r="70" fill="none" stroke="#fff" strokeOpacity="0.25" strokeWidth="1" />
      </svg>

      {mode === "fotossensivel" && (
        <div className={styles.sunControl}>
          <label htmlFor={sliderId} className={styles.sliderLabel}>
            <span>Luz do sol</span>
            <strong>{sun < 25 ? "Ambiente fechado" : sun < 65 ? "Dia nublado" : "Sol forte"}</strong>
          </label>
          <input id={sliderId} type="range" min={0} max={100} value={sun} onChange={(e) => setSun(Number(e.target.value))} className={styles.slider} />
        </div>
      )}
      <p className={styles.treatText} aria-live="polite">
        <strong>{current.label}.</strong> {current.text}
      </p>
    </div>
  );
}
