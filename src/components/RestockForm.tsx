"use client";

import { useState, type FormEvent } from "react";
import type { Variant } from "@/lib/catalog";
import styles from "./ProductDetails.module.css";

export function RestockForm({ variant }: { variant: Variant }) {
  const [phase, setPhase] = useState<"closed" | "open" | "busy" | "done">("closed");
  const [error, setError] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (phase === "busy") return;
    const phone = new FormData(event.currentTarget).get("phone");
    setPhase("busy");
    setError("");
    try {
      const res = await fetch("/api/avise-me", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ variant: variant.id, phone, consent: true }),
      });
      if (res.ok) return setPhase("done");
      setError(res.status === 422 ? "Confira o celular com DDD." : res.status === 409
        ? "A disponibilidade mudou. Atualize a página." : "Tente novamente em alguns minutos.");
    } catch {
      setError("Confira sua conexão e tente novamente.");
    }
    setPhase("open");
  }

  if (phase === "closed") return (
    <button type="button" className={`btn btn-primary ${styles.buy}`} onClick={() => setPhase("open")}>
      Avise-me quando chegar
    </button>
  );
  if (phase === "done") return <p role="status" className={styles.notice}>Pedido de aviso registrado. Se a cor {variant.colorName} voltar, nossa equipe vai avisar pelo WhatsApp.</p>;

  return <form className={styles.notice} onSubmit={submit}>
    <label>WhatsApp com DDD
      <input autoFocus required name="phone" type="tel" inputMode="tel" autoComplete="tel" maxLength={22} placeholder="(11) 99999-9999" />
    </label>
    <small>Ao confirmar, você autoriza a Olhar Fino a avisar por WhatsApp se esta armação voltar na cor {variant.colorName}. O aviso não reserva a peça.</small>
    {error && <strong role="alert">{error}</strong>}
    <button className="btn btn-primary" disabled={phase === "busy"}>{phase === "busy" ? "Registrando…" : "Confirmar aviso"}</button>
  </form>;
}
