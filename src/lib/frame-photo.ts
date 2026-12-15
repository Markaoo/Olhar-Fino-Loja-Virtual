import sharp from "sharp";
import type { Variant } from "./catalog";

// Gera uma cópia pequena para o histórico. A URL vem do catálogo lido no servidor.
export async function captureFrame(variant: Variant) {
  const base = new URL(process.env.SUPABASE_URL!);
  const url = new URL(variant.images[0]);
  if (url.origin !== base.origin || !url.pathname.startsWith("/storage/v1/object/public/produtos/")) {
    throw new Error("Origem da imagem inválida");
  }
  const response = await fetch(url, { redirect: "error", cache: "no-store", signal: AbortSignal.timeout(9000) });
  if (!response.ok || !response.body) throw new Error("Foto da armação indisponível");
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > 10 * 1024 * 1024) {
      await reader.cancel();
      throw new Error("Foto da armação muito grande");
    }
    chunks.push(value);
  }
  const jpeg = await sharp(Buffer.concat(chunks), { limitInputPixels: 25000000 })
    .rotate().resize(720, 720, { fit: "inside", withoutEnlargement: true })
    .flatten({ background: "#ffffff" }).jpeg({ quality: 82 }).toBuffer();
  if (jpeg.length > 262144) throw new Error("Foto da armação muito grande");
  return jpeg.toString("base64");
}
