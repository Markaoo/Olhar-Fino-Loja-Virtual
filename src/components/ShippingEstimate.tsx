"use client";

import { useState } from "react";

export function ShippingEstimate({ cep, itemValuesCents }: { cep: string; itemValuesCents: number[] }) {
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function estimate() {
    setLoading(true);
    setMessage("");
    try {
      const response = await fetch("/api/frete", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cep, itemValuesCents }),
      });
      const result = await response.json();
      if (!response.ok) {
        setMessage(response.status === 422 ? "Precisamos confirmar a disponibilidade de entrega para este CEP." : "Não foi possível consultar o prazo agora.");
        return;
      }
      const days = result.cheapest.days;
      setMessage((result.sandbox ? "Simulação: " : "") + "Estimativa de transporte após a postagem: " + days + (days === 1 ? " dia útil." : " dias úteis."));
    } catch {
      setMessage("Não foi possível consultar o prazo agora.");
    } finally {
      setLoading(false);
    }
  }

  return <div>
    <button type="button" className="btn" disabled={loading} onClick={estimate}>
      {loading ? "Consultando…" : "Consultar prazo de entrega"}
    </button>
    <p role="status">{message}</p>
  </div>;
}
