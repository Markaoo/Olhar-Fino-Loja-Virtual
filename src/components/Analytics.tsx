"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { PIXEL_ID, loadPixel, pixelPageView, readConsent, saveConsent, track, visitSource, type Consent } from "@/lib/analytics";
import styles from "./Analytics.module.css";

/** Conta cada página vista no funil e cuida do aviso de cookies e do pixel da Meta. */
export function Analytics() {
  const pathname = usePathname();
  const [consent, setConsent] = useState<Consent | "carregando">("carregando");
  const first = useRef(true);

  useEffect(() => {
    visitSource();
    const sync = () => {
      const c = readConsent();
      setConsent(c);
      if (c === "sim") loadPixel();
    };
    sync();
    window.addEventListener("olharfino:consent", sync);
    return () => window.removeEventListener("olharfino:consent", sync);
  }, []);

  useEffect(() => {
    if (pathname.startsWith("/equipe")) return;
    track("page_view");
    // O pixel já manda o PageView da primeira página ao carregar.
    if (first.current) first.current = false;
    else pixelPageView();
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

  // Sem pixel configurado não há cookie de terceiros: não precisa perguntar.
  if (!PIXEL_ID || consent !== null || pathname.startsWith("/equipe")) return null;
  return (
    <div className={styles.banner} role="region" aria-label="Aviso de cookies">
      <p>
        Usamos cookies da Meta (Facebook e Instagram) para medir nossos anúncios. Você escolhe.{" "}
        <Link href="/privacidade">Saiba mais</Link>
      </p>
      <div className={styles.actions}>
        <button type="button" className="btn btn-outline" onClick={() => saveConsent("nao")}>
          Recusar
        </button>
        <button type="button" className="btn btn-primary" onClick={() => saveConsent("sim")}>
          Aceitar
        </button>
      </div>
    </div>
  );
}
