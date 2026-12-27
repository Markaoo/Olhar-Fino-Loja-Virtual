import type { Metadata } from "next";
import { TryOn } from "@/components/tryon/TryOn";
import { getCatalog } from "@/lib/catalog-server";
import { tryOnFrames } from "@/lib/tryon";

export const metadata: Metadata = {
  title: "Provador virtual de óculos: prove no seu rosto",
  alternates: { canonical: "/provador" },
  description: "Prove as armações da Óticas Olhar Fino no seu rosto, pela câmera ou por uma foto. Tudo processado no seu aparelho.",
};

export default async function TryOnPage({ searchParams }: { searchParams: Promise<{ modelo?: string }> }) {
  const { modelo } = await searchParams;
  return (
    <div className="container section" style={{ paddingTop: "2rem" }}>
      <span className="eyebrow">Provador virtual</span>
      <h1 style={{ marginBottom: "1.25rem" }}>Veja como fica no seu rosto</h1>
      <TryOn frames={tryOnFrames(await getCatalog())} initialSlug={modelo} />
    </div>
  );
}
