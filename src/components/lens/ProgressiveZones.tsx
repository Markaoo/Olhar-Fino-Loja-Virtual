"use client";

import { useId, useState } from "react";
import { multifocalFields } from "@/lib/lenses";
import styles from "./LensGuide.module.css";

/*
 * Mapa das zonas do multifocal: longe em cima, corredor intermediário no meio,
 * perto embaixo e as laterais com desfoque. Quanto melhor o campo, mais largos
 * o corredor e a área de perto. Proporções ilustrativas.
 */

const GEOMETRY: Record<string, { far: number; corridor: number; near: number; blur: number }> = {
  "campo-essencial": { far: 210, corridor: 22, near: 86, blur: 0.85 },
  "campo-amplo": { far: 240, corridor: 38, near: 126, blur: 0.65 },
  "campo-premium": { far: 262, corridor: 54, near: 162, blur: 0.45 },
};

function sidePath(g: { far: number; corridor: number; near: number }, side: 1 | -1) {
  const cx = 150;
  const x = (half: number) => cx - side * half;
  const edge = side === 1 ? -10 : 310;
  // Começa na borda, desce pela fronteira da zona de longe, estreita no corredor e abre na zona de perto.
  return [
    `M${edge} 80`,
    `L${x(g.far / 2)} 96`,
    `C${x(g.far / 2 - 30)} 104 ${x(g.corridor / 2 + 8)} 112 ${x(g.corridor / 2)} 132`,
    `C${x(g.corridor / 2)} 146 ${x(g.near / 2 - 6)} 154 ${x(g.near / 2)} 168`,
    `L${x(g.near / 2 + 14)} 230`,
    `L${edge} 230 Z`,
  ].join(" ");
}

export function ProgressiveZones({ compact = false, initial = "campo-amplo" }: { compact?: boolean; initial?: string }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const [field, setField] = useState(GEOMETRY[initial] ? initial : "campo-amplo");
  const g = GEOMETRY[field];
  const option = multifocalFields.find((o) => o.id === field);

  return (
    <div className={styles.tool} data-compact={compact}>
      <div className={styles.segmented} role="radiogroup" aria-label="Campo de visão do multifocal">
        {multifocalFields.map((o) => (
          <button key={o.id} type="button" role="radio" aria-checked={field === o.id} onClick={() => setField(o.id)}>
            {o.title.replace("Campo ", "")}
          </button>
        ))}
      </div>

      <figure className={styles.zonesFigure}>
        <svg viewBox="0 0 300 220" className={`tema-fixo ${styles.zonesSvg}`} role="img" aria-label={`Zonas de visão do ${option?.title ?? "multifocal"}`}>
          <defs>
            <clipPath id={`clip${uid}`}>
              <path d="M150 8 C 240 8 292 40 292 104 C 292 170 240 212 150 212 C 60 212 8 170 8 104 C 8 40 60 8 150 8 Z" />
            </clipPath>
            <filter id={`soft${uid}`} x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="6" />
            </filter>
            <pattern id={`hatch${uid}`} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <rect width="6" height="6" fill="#d8c5ae" />
              <line x1="0" y1="0" x2="0" y2="6" stroke="#b9a184" strokeWidth="2" />
            </pattern>
          </defs>
          <g clipPath={`url(#clip${uid})`}>
            <rect width="300" height="220" fill="#eef4f1" />
            <g opacity={g.blur} filter={`url(#soft${uid})`}>
              <path d={sidePath(g, 1)} fill={`url(#hatch${uid})`} />
              <path d={sidePath(g, -1)} fill={`url(#hatch${uid})`} />
            </g>
          </g>
          <path
            d="M150 8 C 240 8 292 40 292 104 C 292 170 240 212 150 212 C 60 212 8 170 8 104 C 8 40 60 8 150 8 Z"
            fill="none"
            stroke="#4a1f2d"
            strokeWidth="2.5"
          />
          <text x="150" y="58" textAnchor="middle" className={styles.zoneLabel}>
            Longe
          </text>
          <text x="150" y="137" textAnchor="middle" className={styles.zoneLabelSmall}>
            Meia distância
          </text>
          <text x="150" y="192" textAnchor="middle" className={styles.zoneLabel}>
            Perto
          </text>
          <text x="58" y="158" textAnchor="middle" className={styles.zoneLabelBlur}>
            desfoque
          </text>
          <text x="242" y="158" textAnchor="middle" className={styles.zoneLabelBlur}>
            desfoque
          </text>
        </svg>
        {option && (
          <figcaption className={styles.zonesCaption} aria-live="polite">
            <strong>{option.title}.</strong> {option.subtitle}. {option.bullets.join(". ")}.
          </figcaption>
        )}
      </figure>
      {!compact && (
        <p className={styles.note}>
          Toda lente multifocal tem áreas de desfoque nas laterais de baixo. Nos campos mais amplos elas ficam menores, e a adaptação costuma ser mais
          rápida.
        </p>
      )}
    </div>
  );
}
