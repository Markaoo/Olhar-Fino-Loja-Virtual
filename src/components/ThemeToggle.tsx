"use client";

import { useEffect, useState } from "react";

type Theme = "light" | "dark";

/*
 * Roda no <head>, antes de pintar a página: aplica o tema escolhido (ou o do
 * celular/computador) para não piscar branco ao abrir no modo noturno.
 */
export const themeScript = `(function(){try{var t=localStorage.getItem("tema");if(t!=="dark"&&t!=="light"){t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}document.documentElement.dataset.theme=t;document.documentElement.setAttribute("data-glass-appearance",t)}catch(e){}})()`;

function applyTheme(next: Theme, save: boolean) {
  const root = document.documentElement;
  root.classList.add("tema-trocando");
  root.dataset.theme = next;
  // O vidro líquido do cabeçalho acompanha o tema (a biblioteca observa este atributo).
  root.setAttribute("data-glass-appearance", next);
  if (save) {
    try {
      localStorage.setItem("tema", next);
    } catch {}
  }
  window.setTimeout(() => root.classList.remove("tema-trocando"), 350);
}

/** Botão de modo noturno. Sem escolha salva, segue o tema do aparelho. */
export function ThemeToggle({ className }: { className?: string }) {
  const [theme, setTheme] = useState<Theme | null>(null);

  useEffect(() => {
    setTheme(document.documentElement.dataset.theme === "dark" ? "dark" : "light");
    const media = matchMedia("(prefers-color-scheme: dark)");
    const onChange = (event: MediaQueryListEvent) => {
      if (localStorage.getItem("tema")) return;
      const next = event.matches ? "dark" : "light";
      applyTheme(next, false);
      setTheme(next);
    };
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);

  const isDark = theme === "dark";

  return (
    <button
      type="button"
      className={className}
      aria-label="Modo noturno"
      aria-pressed={isDark}
      title={isDark ? "Voltar ao modo claro" : "Ativar modo noturno"}
      onClick={() => {
        const next = isDark ? "light" : "dark";
        applyTheme(next, true);
        setTheme(next);
      }}
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {isDark ? (
          <>
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2.5v2 M12 19.5v2 M2.5 12h2 M19.5 12h2 M5.3 5.3l1.4 1.4 M17.3 17.3l1.4 1.4 M5.3 18.7l1.4-1.4 M17.3 6.7l1.4-1.4" />
          </>
        ) : (
          <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />
        )}
      </svg>
    </button>
  );
}
