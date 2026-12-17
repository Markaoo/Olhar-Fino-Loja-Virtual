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
