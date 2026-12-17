"use client";

import { usePathname } from "next/navigation";
import { whatsappLink } from "@/lib/store";
import { track } from "@/lib/analytics";
import styles from "./WhatsAppFloat.module.css";

/** Botão fixo do WhatsApp. Some no checkout e no pedido para não cobrir o botão de pagar. */
export function WhatsAppFloat() {
  const pathname = usePathname();
  if (pathname.startsWith("/checkout") || pathname.startsWith("/pedido") || pathname.startsWith("/equipe")) return null;
  return (
    <a
      className={styles.float}
      href={whatsappLink("Olá! Vim pelo site da Olhar Fino e quero tirar uma dúvida.")}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Falar com a loja no WhatsApp"
      onClick={() => track("whatsapp_click")}
    >
      <svg viewBox="0 0 32 32" aria-hidden="true">
        <path
          fill="currentColor"
          d="M16 3a13 13 0 0 0-11.2 19.6L3 29l6.6-1.7A13 13 0 1 0 16 3zm0 23.6a10.6 10.6 0 0 1-5.4-1.5l-.4-.2-3.9 1 1-3.8-.2-.4A10.6 10.6 0 1 1 16 26.6zm5.8-7.9c-.3-.2-1.9-.9-2.2-1s-.5-.2-.7.2-.8 1-1 1.2-.4.2-.7 0a8.7 8.7 0 0 1-2.6-1.6 9.6 9.6 0 0 1-1.8-2.2c-.2-.3 0-.5.1-.7l.5-.6.3-.5a.6.6 0 0 0 0-.5l-1-2.4c-.3-.6-.5-.5-.7-.5h-.6a1.2 1.2 0 0 0-.9.4 3.7 3.7 0 0 0-1.1 2.7 6.4 6.4 0 0 0 1.3 3.4 14.7 14.7 0 0 0 5.7 5c2.1.9 2.9 1 4 .8a3.4 3.4 0 0 0 2.2-1.6 2.8 2.8 0 0 0 .2-1.6c-.1-.1-.3-.2-.6-.3z"
        />
      </svg>
      <span className={styles.label}>Dúvidas? Fale com a gente</span>
    </a>
  );
}
