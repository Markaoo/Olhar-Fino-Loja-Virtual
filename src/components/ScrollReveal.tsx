"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/*
 * Revela com suavidade o que tiver data-reveal quando chega à tela.
 * data-reveal-stagger no pai revela os filhos em sequência.
 * Sem JavaScript, ou com "reduzir movimento" ligado, tudo aparece normalmente.
 * Confere a posição a cada rolagem (no máximo uma vez por quadro), então nada
 * fica escondido mesmo com rolagem muito rápida ou link com âncora.
 */
export function ScrollReveal() {
  const pathname = usePathname();

  useEffect(() => {
    const root = document.documentElement;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      root.classList.remove("reveal-on");
      return;
    }

    document.querySelectorAll<HTMLElement>("[data-reveal-stagger]").forEach((parent) => {
      Array.from(parent.children).forEach((child, index) => {
        const el = child as HTMLElement;
        el.setAttribute("data-reveal", "");
        el.style.setProperty("--reveal-i", String(index));
      });
    });

    let pending = Array.from(document.querySelectorAll<HTMLElement>("[data-reveal]:not([data-revealed])"));
    let frame = 0;

    const check = () => {
      frame = 0;
      const limit = window.innerHeight * 0.92;
      pending = pending.filter((el) => {
        if (el.getBoundingClientRect().top < limit) {
          el.setAttribute("data-revealed", "");
          return false;
        }
        return true;
      });
      if (pending.length === 0) stop();
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(check);
    };
    const stop = () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };

    root.classList.add("reveal-on");
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    check();

    return () => {
      stop();
      if (frame) cancelAnimationFrame(frame);
    };
  }, [pathname]);

  return null;
}
