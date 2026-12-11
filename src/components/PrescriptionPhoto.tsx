"use client";

import { useRef, useState } from "react";
import styles from "@/app/checkout/checkout.module.css";

export function PrescriptionPhoto({ photo, onChange, onBusy, disabled }: {
  photo: string; onChange: (photo: string) => void; onBusy: (busy: boolean) => void; disabled: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function select(file?: File) {
    if (!file) return;
    onChange("");
    setError("");
    setBusy(true);
    onBusy(true);
    const url = URL.createObjectURL(file);
    try {
      if (file.size > 20 * 1024 * 1024) throw new Error("Escolha uma foto de até 20 MB.");
      if (!["image/jpeg","image/png","image/webp"].includes(file.type)) throw new Error("Escolha uma foto JPG, PNG ou WebP.");
      const image = new Image();
      image.src = url;
      await image.decode();
      const scale = Math.min(1, 2300 / Math.max(image.naturalWidth, image.naturalHeight));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Não foi possível preparar a foto.");
      ctx.fillStyle = "#fff";
      ctx.fillRect(0,0,canvas.width,canvas.height);
      ctx.drawImage(image,0,0,canvas.width,canvas.height);
      const data = canvas.toDataURL("image/jpeg",0.88).split(",")[1];
      if (!data || data.length > 2796204) throw new Error("Escolha uma foto menor e com o texto legível.");
      onChange(data);
    } catch (e) {
      setError(e instanceof Error && e.name === "Error" ? e.message : "Não foi possível ler a foto. Escolha outra imagem.");
      if (input.current) input.current.value = "";
    } finally {
      URL.revokeObjectURL(url);
      onBusy(false);
      setBusy(false);
    }
  }

  return <fieldset className={styles.prescriptionUpload} disabled={disabled || busy}>
    <legend>Receita de grau</legend>
    <label>Foto da receita (opcional)
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>void select(e.target.files?.[0])} />
    </label>
    <small>Ao anexar a foto, você a envia à equipe da Olhar Fino para conferir as lentes deste pedido.</small>
    <p role="status">{busy ? "Preparando a foto…" : photo ? "Foto pronta para enviar com o pedido." : ""}</p>
    {error && <p role="alert">{error}</p>}
    {photo && <button type="button" onClick={()=>{onChange(""); if(input.current) input.current.value="";}}>Remover foto</button>}
  </fieldset>;
}
