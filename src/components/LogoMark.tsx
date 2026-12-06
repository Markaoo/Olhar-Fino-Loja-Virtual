/*
 * Símbolo da Olhar Fino redesenhado em vetor a partir do logo enviado pelo dono:
 * o traço de cima (claro) e o de baixo (dourado) formam um olho estilizado.
 * Em fundo claro, o traço de cima usa o vinho.
 */
export function LogoMark({ variant = "light", className }: { variant?: "light" | "dark"; className?: string }) {
  const top = variant === "dark" ? "#F7F3ED" : "#4A1F2D";
  return (
    <svg viewBox="0 0 120 56" className={className} aria-hidden="true" focusable="false">
      <path d="M4 34 C 26 6, 78 -2, 116 18 C 82 6, 38 10, 4 34 Z" fill={top} />
      <path d="M4 34 C 34 22, 72 22, 104 34 C 74 52, 34 52, 4 34 Z" fill="none" stroke="#B8924A" strokeWidth="3.2" strokeLinecap="round" />
    </svg>
  );
}
