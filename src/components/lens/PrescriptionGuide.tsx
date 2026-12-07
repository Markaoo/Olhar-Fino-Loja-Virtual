"use client";

import { useState } from "react";
import styles from "./LensGuide.module.css";

/* Receita de exemplo, clicável: cada campo explica o que significa. */

type Field = "olho" | "esf" | "cil" | "eixo" | "adicao" | "dp";

const INFO: Record<Field, { title: string; text: string }> = {
  olho: {
    title: "OD e OE",
    text: "OD é o olho direito e OE o esquerdo. Algumas receitas usam as siglas em latim, iguais. Cada olho pode ter um grau diferente.",
  },
  esf: {
    title: "Esférico (ESF)",
    text: "É o grau principal. Sinal de menos (−) é miopia, dificuldade de ver de longe. Sinal de mais (+) é hipermetropia. Quanto maior o número, mais grau.",
  },
  cil: {
    title: "Cilíndrico (CIL)",
    text: "É o astigmatismo, que deixa a imagem distorcida ou sombreada. Quando aparece, sempre vem acompanhado do eixo.",
  },
  eixo: {
    title: "Eixo",
    text: "Indica a direção do astigmatismo, de 0 a 180 graus. Não é força de grau: é a posição em que a lente é montada.",
  },
  adicao: {
    title: "Adição (AD)",
    text: "Grau extra para enxergar de perto, comum depois dos 40 anos (vista cansada). Quem tem adição usa multifocal ou óculos de leitura.",
  },
  dp: {
    title: "DP (distância pupilar)",
    text: "Distância entre o centro das pupilas, em milímetros. Serve para centralizar a lente no seu olho. Se não estiver na receita, a equipe orienta pelo WhatsApp como medir.",
  },
};

const ROWS = [
  { eye: "OD", esf: "−2,25", cil: "−0,75", eixo: "180°", adicao: "+2,00" },
  { eye: "OE", esf: "−2,00", cil: "−0,50", eixo: "170°", adicao: "+2,00" },
];

export function PrescriptionGuide({ compact = false }: { compact?: boolean }) {
  const [field, setField] = useState<Field>("esf");
  const head = (f: Field, label: string) => (
    <th scope="col">
      <button type="button" aria-pressed={field === f} onClick={() => setField(f)}>
        {label}
      </button>
    </th>
  );
  const cell = (f: Field, value: string) => (
    <td data-active={field === f}>
      <button type="button" onClick={() => setField(f)} tabIndex={-1} aria-hidden="true">
        {value}
      </button>
    </td>
  );

  return (
    <div className={styles.tool} data-compact={compact}>
      <div className={styles.rxPaper}>
        <p className={styles.rxTitle}>Receita de óculos · exemplo</p>
        <table className={styles.rxTable}>
          <thead>
            <tr>
              <th scope="col">
                <button type="button" aria-pressed={field === "olho"} onClick={() => setField("olho")}>
                  Olho
                </button>
              </th>
              {head("esf", "Esf.")}
              {head("cil", "Cil.")}
              {head("eixo", "Eixo")}
              {head("adicao", "Adição")}
            </tr>
          </thead>
          <tbody>
            {ROWS.map((r) => (
              <tr key={r.eye}>
                <th scope="row" data-active={field === "olho"}>
                  {r.eye}
                </th>
                {cell("esf", r.esf)}
                {cell("cil", r.cil)}
                {cell("eixo", r.eixo)}
                {cell("adicao", r.adicao)}
              </tr>
            ))}
          </tbody>
        </table>
        <button type="button" className={styles.rxDp} aria-pressed={field === "dp"} onClick={() => setField("dp")}>
          DP: 62 mm
        </button>
      </div>
      <div className={styles.rxInfo} aria-live="polite">
        <p className={styles.rxInfoTitle}>{INFO[field].title}</p>
        <p>{INFO[field].text}</p>
        {!compact && <p className={styles.note}>Toque nos campos da receita para ver o que cada um significa.</p>}
      </div>
    </div>
  );
}
