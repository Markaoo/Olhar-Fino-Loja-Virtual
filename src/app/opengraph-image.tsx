import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { LOGO_BOTTOM, LOGO_TOP, LOGO_VIEWBOX } from "@/components/LogoMark";

/*
 * Prévia do link (WhatsApp, Instagram, Facebook). Gerada no build como PNG,
 * com o logo e a fonte da marca. Vale para todas as páginas que não definem a sua.
 */
export const alt = "Óticas Olhar Fino — A elegância começa no olhar.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const fontDir = join(process.cwd(), "node_modules/@fontsource/cormorant-garamond/files");

export default async function OpenGraphImage() {
  const [serif, serifItalic] = await Promise.all([
    readFile(join(fontDir, "cormorant-garamond-latin-600-normal.woff")),
    readFile(join(fontDir, "cormorant-garamond-latin-600-italic.woff")),
  ]);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: "radial-gradient(120% 120% at 100% 0%, #6a2c40 0%, #4a1f2d 45%, #36151f 100%)",
          color: "#f7f3ed",
          fontFamily: "Cormorant",
        }}
      >
        <svg width="260" height="110" viewBox={LOGO_VIEWBOX}>
          <path d={LOGO_TOP} fill="#F3E7D6" />
          <path d={LOGO_BOTTOM} fill="#E2BC6E" />
        </svg>
        <div style={{ marginTop: 28, fontSize: 30, letterSpacing: 14, color: "#e2bc6e", textTransform: "uppercase" }}>Óticas</div>
        <div style={{ fontSize: 112, lineHeight: 1, marginTop: 4 }}>Olhar Fino</div>
        <div style={{ width: 120, height: 2, background: "#b8924a", margin: "34px 0 28px" }} />
        <div style={{ fontSize: 46, fontStyle: "italic", color: "#ebe0d2" }}>A elegância começa no olhar.</div>
        <div style={{ marginTop: 26, fontSize: 28, color: "#d8c5ae", letterSpacing: 2 }}>Lapa · São Paulo · Entrega para todo o Brasil</div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Cormorant", data: serif, weight: 600, style: "normal" },
        { name: "Cormorant", data: serifItalic, weight: 600, style: "italic" },
      ],
    },
  );
}
