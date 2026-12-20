"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { loadPixel, readConsent, track, visitSource } from "@/lib/analytics";

/**
 * Conta cada página vista no funil e carrega o pixel da Meta.
 * Desde 20/12/2026 (decisão do dono) não há aviso de cookies: o pixel carrega para todo mundo,
 * menos quem já tinha clicado em "Recusar" no aviso antigo (essa escolha continua guardada).
 */
export function Analytics() {
  const pathname = usePathname();

  useEffect(() => {
    visitSource();
    if (readConsent() !== "nao" && !pathname.startsWith("/equipe")) loadPixel();
  }, [pathname]);

  useEffect(() => {
    if (pathname.startsWith("/equipe")) return;
    // Vai para o funil, para a Meta pelo servidor e pelo pixel (mesmo id).
    track("page_view");
  }, [pathname]);

  // Engajamento de cada página: segundos com a página na tela e quanto dela a pessoa viu.
  // Vai aos poucos (5 s, 15 s, 30 s...) e ao sair, para não perder quem fecha o app de repente.
  useEffect(() => {
    if (pathname.startsWith("/equipe")) return;
    const path = pathname;
    let active = 0;
    let since = document.visibilityState === "visible" ? Date.now() : 0;
    let maxScroll = 0;
    let sentTime = 0;
    let sentScroll = -1;
    const measure = () => {
      const height = document.documentElement.scrollHeight;
      const seen = height > 0 ? Math.round(Math.min(1, (window.scrollY + window.innerHeight) / height) * 100) : 100;
      if (seen > maxScroll) maxScroll = seen;
    };
    const seconds = () => Math.min(3600, Math.round((active + (since ? Date.now() - since : 0)) / 1000));
    // Ao trocar de página a tela já é a nova: aí não mede de novo, só envia o que foi medido.
    const flush = (measureNow = true) => {
      if (measureNow) measure();
      const s = seconds();
      if (s > sentTime) {
        sentTime = s;
        track("page_time", { value: s, path });
      }
      if (maxScroll > sentScroll) {
        sentScroll = maxScroll;
        track("scroll", { value: maxScroll, path });
      }
    };
    const pause = () => {
      if (since) active += Date.now() - since;
      since = 0;
    };
    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        pause();
        flush();
      } else since = Date.now();
    };
    const onHide = () => {
      pause();
      flush();
    };
    let frame = 0;
    const onScroll = () => {
      if (!frame)
        frame = requestAnimationFrame(() => {
          frame = 0;
          measure();
        });
    };
    const timers = [5, 15, 30, 60, 120, 300].map((s) => window.setTimeout(() => flush(), s * 1000));
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", onHide);
    return () => {
      timers.forEach((t) => window.clearTimeout(t));
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", onHide);
      pause();
      flush(false);
    };
  }, [pathname]);

  return null;
}
