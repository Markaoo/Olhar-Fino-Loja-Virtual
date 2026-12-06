/*
 * Símbolo da Olhar Fino em vetor, redesenhado a partir do logo enviado pelo dono:
 * em cima, um arco claro afinando nas pontas (sobrancelha/pálpebra); embaixo,
 * um traço dourado em "S" que desce à esquerda e sobe afinando à direita.
 * Em fundo claro, o arco de cima usa o vinho.
 */
export const LOGO_VIEWBOX = "0 0 104 44";
export const LOGO_TOP =
  "M2 33 C 26 16, 48 2, 66 4 C 82 5, 94 14, 101 24 C 92 17, 80 10.5, 65 10 C 46 9.5, 24 21, 2 33 Z";
export const LOGO_BOTTOM =
  "M18 35 C 28 43.5, 42 44, 56 37.5 C 70 31, 82 24, 91 22 C 80 20.5, 68 23.5, 56 29 C 44 34.5, 30 38.5, 18 35 Z";

export function LogoMark({ variant = "light", className }: { variant?: "light" | "dark"; className?: string }) {
  // No fundo claro o arco acompanha o vinho do tema (fica rosé no modo noturno).
  const top = variant === "dark" ? "#F3E7D6" : "var(--vinho, #4A1F2D)";
  return (
    <svg viewBox={LOGO_VIEWBOX} className={className} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="of-logo-gold" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#B07F35" />
          <stop offset="0.55" stopColor="#E2BC6E" />
          <stop offset="1" stopColor="#B8924A" />
        </linearGradient>
      </defs>
      <path d={LOGO_TOP} style={{ fill: top }} />
      <path d={LOGO_BOTTOM} fill="url(#of-logo-gold)" />
    </svg>
  );
}
