import {
  AUDIENCES,
  CATEGORIES,
  FRAME_SHAPES,
  MATERIALS,
  localProducts,
  type Availability,
  type Product,
  type Variant,
} from "./catalog";

/*
 * Catálogo lido do Supabase. SÓ PARA O SERVIDOR: usa a chave secreta.
 * Chama a função public.store_catalog() (liberada só para a chave secreta),
 * que devolve os produtos publicados com as variações.
 * O resultado fica em cache por 60 segundos: uma mudança no banco aparece no
 * site em até 1 minuto. Sem banco configurado, ou se ele falhar, vale a lista
 * local (localProducts), para a loja nunca ficar sem vitrine.
 */

const REVALIDATE_SECONDS = 60;
const BUCKET = "produtos";
const AVAILABILITY: Availability[] = ["disponivel", "ultimas", "encomenda"];

type Row = Record<string, unknown>;

const isOneOf = <T extends string>(list: readonly T[], value: unknown): value is T =>
  typeof value === "string" && (list as readonly string[]).includes(value);

function photoUrl(base: string, path: string): string {
  if (path.startsWith("/") || path.startsWith("https://")) return path;
  return `${base}/storage/v1/object/public/${BUCKET}/${path.split("/").map(encodeURIComponent).join("/")}`;
}

function toVariant(base: string, raw: Row): Variant | null {
  if (typeof raw.id !== "string" || typeof raw.colorName !== "string" || typeof raw.swatch !== "string") return null;
  const images = Array.isArray(raw.images) ? raw.images.filter((i): i is string => typeof i === "string" && i.length > 0) : [];
  return {
    id: raw.id,
    colorName: raw.colorName,
    swatch: raw.swatch,
    swatchStyle: typeof raw.swatchStyle === "string" && raw.swatchStyle ? raw.swatchStyle : undefined,
    availability: isOneOf(AVAILABILITY, raw.availability) ? raw.availability : "encomenda",
    images: images.map((path) => photoUrl(base, path)),
  };
}

function toMeasurements(raw: unknown): Product["measurements"] {
  if (!raw || typeof raw !== "object") return null;
  const m = raw as Row;
  const lens = Number(m.lens), bridge = Number(m.bridge), temple = Number(m.temple);
  return [lens, bridge, temple].every((n) => Number.isFinite(n) && n > 0) ? { lens, bridge, temple } : null;
}

/** Converte uma linha do banco; devolve null (e o produto some da vitrine) se algo essencial estiver errado. */
function toProduct(base: string, raw: Row): Product | null {
  if (typeof raw.slug !== "string" || typeof raw.name !== "string") return null;
  if (!isOneOf(CATEGORIES, raw.category) || !isOneOf(FRAME_SHAPES, raw.shape)) return null;
  if (!isOneOf(MATERIALS, raw.material) || !isOneOf(AUDIENCES, raw.audience)) return null;
  const priceCents = Number(raw.priceCents);
  if (!Number.isInteger(priceCents) || priceCents <= 0) return null;
  const variants = (Array.isArray(raw.variants) ? raw.variants : [])
    .map((v) => toVariant(base, v as Row))
    .filter((v): v is Variant => v !== null);
  if (variants.length === 0) return null;
  return {
    slug: raw.slug,
    name: raw.name,
    ref: typeof raw.ref === "string" && raw.ref ? raw.ref : undefined,
    category: raw.category,
    shape: raw.shape,
    material: raw.material,
    audience: raw.audience,
    priceCents,
    measurements: toMeasurements(raw.measurements),
    description: typeof raw.description === "string" ? raw.description : "",
    variants,
    demo: raw.demo !== false,
  };
}

export async function getCatalog(): Promise<Product[]> {
  const base = process.env.SUPABASE_URL?.replace(/\/$/, "");
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!base || !key) return localProducts;

  try {
    const headers: Record<string, string> = { apikey: key, Accept: "application/json" };
    if (key.startsWith("eyJ")) headers.Authorization = `Bearer ${key}`;
    // Função "stable": o PostgREST aceita GET, e o Next guarda a resposta em cache.
    const res = await fetch(`${base}/rest/v1/rpc/store_catalog`, {
      headers,
      next: { revalidate: REVALIDATE_SECONDS, tags: ["catalog"] },
    });
    if (!res.ok) throw new Error(`Supabase ${res.status}`);
    const body: unknown = await res.json();
    const list = (Array.isArray(body) ? body : []).map((row) => toProduct(base, row as Row)).filter((p): p is Product => p !== null);
    if (list.length === 0) throw new Error("catálogo vazio");
    return list;
  } catch (error) {
    console.error("[catalogo] usando a lista local:", error instanceof Error ? error.message : error);
    return localProducts;
  }
}
