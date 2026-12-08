"use client";

import { useEffect, useState } from "react";
import styles from "@/app/checkout/checkout.module.css";

type State =
  | { status: "loading" }
  | { status: "ok"; days: number; sandbox: boolean }
  | { status: "indisponivel" }
  | { status: "erro" };

/*
 * Prazo do transporte pelo Melhor Envio (o frete continua grátis para o cliente).
 * Consulta sozinho quando o CEP fica completo; o componente é recriado a cada CEP (key).
 * Soma o prazo das lentes, quando houver, para mostrar uma previsão total.
 */
export function ShippingEstimate({
  cep,
  itemValuesCents,
  productionDays,
}: {
  cep: string;
  itemValuesCents: number[];
  productionDays?: [number, number];
}) {
  const [state, setState] = useState<State>({ status: "loading" });
  const values = itemValuesCents.join(",");

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/frete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ cep, itemValuesCents: values.split(",").map(Number) }),
      signal: controller.signal,
    })
      .then(async (response) => {
        const result = await response.json();
        if (response.status === 422) return setState({ status: "indisponivel" });
        if (!response.ok || typeof result?.cheapest?.days !== "number") return setState({ status: "erro" });
        setState({ status: "ok", days: result.cheapest.days, sandbox: Boolean(result.sandbox) });
      })
      .catch((error) => {
        if (error?.name !== "AbortError") setState({ status: "erro" });
      });
    return () => controller.abort();
  }, [cep, values]);

  let text = "";
  if (state.status === "loading") text = "Consultando o prazo de entrega para o seu CEP...";
  if (state.status === "indisponivel") text = "Vamos confirmar a entrega para este CEP pelo WhatsApp depois do pedido.";
  if (state.status === "erro") text = "Não conseguimos consultar o prazo agora. Ele aparece no rastreio quando o pedido sair.";
  if (state.status === "ok") {
    const plural = (n: number) => (n === 1 ? "dia útil" : "dias úteis");
    const transit = `Transporte: ${state.days} ${plural(state.days)} depois da postagem.`;
    const total = productionDays
      ? ` Previsão total: ${productionDays[0] + state.days} a ${productionDays[1] + state.days} dias úteis, contando a montagem das lentes.`
      : "";
    text = (state.sandbox ? "Simulação: " : "") + transit + total;
  }

  return (
    <p className={styles.small} role="status" aria-busy={state.status === "loading"}>
      {text}
    </p>
  );
}
