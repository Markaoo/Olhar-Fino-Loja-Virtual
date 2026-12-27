"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import {
  AUDIENCES,
  CATEGORIES,
  FRAME_SHAPES,
  MATERIALS,
  filterProducts,
  type Audience,
  type CatalogFilters,
  type Category,
  type FrameShape,
  type Material,
  type Product,
  type SortKey,
} from "@/lib/catalog";
import { ProductCard } from "./ProductCard";
import styles from "./CatalogBrowser.module.css";

const PRICE_STEPS = [20000, 30000, 40000] as const;
const SORTS: { value: SortKey; label: string }[] = [
  { value: "relevancia", label: "Destaques" },
  { value: "menor-preco", label: "Menor preço" },
  { value: "maior-preco", label: "Maior preço" },
  { value: "nome", label: "Nome (A-Z)" },
];

function pick<T extends string>(value: string | null, allowed: readonly T[]): T | "" {
  return value && (allowed as readonly string[]).includes(value) ? (value as T) : "";
}

function pickList<T extends string>(value: string | null, allowed: readonly T[]): T[] {
  if (!value) return [];
  return value.split(",").filter((item): item is T => (allowed as readonly string[]).includes(item));
}

function fromParams(params: URLSearchParams): CatalogFilters {
  const max = Number(params.get("ate"));
  return {
    q: params.get("q") ?? "",
    category: pick<Category>(params.get("categoria"), CATEGORIES),
    shapes: pickList<FrameShape>(params.get("formato"), FRAME_SHAPES),
    materials: pickList<Material>(params.get("material"), MATERIALS),
    audience: pick<Audience>(params.get("publico"), AUDIENCES),
    maxPriceCents: Number.isFinite(max) && max > 0 ? max : null,
    sort: pick<SortKey>(params.get("ordem"), SORTS.map((s) => s.value)) || "relevancia",
  };
}

function toQuery(f: CatalogFilters): string {
  const params = new URLSearchParams();
  if (f.q.trim()) params.set("q", f.q.trim());
  if (f.category) params.set("categoria", f.category);
  if (f.shapes.length) params.set("formato", f.shapes.join(","));
  if (f.materials.length) params.set("material", f.materials.join(","));
  if (f.audience) params.set("publico", f.audience);
  if (f.maxPriceCents) params.set("ate", String(f.maxPriceCents));
  if (f.sort !== "relevancia") params.set("ordem", f.sort);
  const query = params.toString();
  return query ? `?${query}` : "";
}

function toggle<T>(list: T[], item: T): T[] {
  return list.includes(item) ? list.filter((value) => value !== item) : [...list, item];
}

/** hideCategory: nas páginas só de grau ou só de sol, a lista já vem separada. */
export function CatalogBrowser({ products, hideCategory = false }: { products: Product[]; hideCategory?: boolean }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const filters = useMemo(() => fromParams(new URLSearchParams(searchParams.toString())), [searchParams]);
  const [query, setQuery] = useState(filters.q);
  const [panelOpen, setPanelOpen] = useState(false);

  const results = useMemo(() => filterProducts(products, filters), [products, filters]);

  const update = (patch: Partial<CatalogFilters>) => {
    router.replace(`${pathname}${toQuery({ ...filters, ...patch })}`, { scroll: false });
  };

  const activeCount =
    Number(Boolean(filters.category)) +
    filters.shapes.length +
    filters.materials.length +
    Number(Boolean(filters.audience)) +
    Number(Boolean(filters.maxPriceCents));

  const clearAll = () => {
    setQuery("");
    router.replace(pathname, { scroll: false });
  };

  return (
    <div className={styles.layout}>
      <form
        role="search"
        className={styles.search}
        onSubmit={(event) => {
          event.preventDefault();
          update({ q: query });
        }}
      >
        <label htmlFor="busca" className="visually-hidden">
          Buscar armações
        </label>
        <input
          id="busca"
          type="search"
          placeholder="Buscar modelo ou cor"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            if (event.target.value === "") update({ q: "" });
          }}
          className={styles.searchInput}
        />
        <button type="submit" className="btn btn-primary">
          Buscar
        </button>
      </form>

      <div className={styles.toolbar}>
        <button
          type="button"
          className={`btn btn-outline ${styles.filterToggle}`}
          aria-expanded={panelOpen}
          aria-controls="filtros"
          onClick={() => setPanelOpen((value) => !value)}
        >
          Filtros{activeCount ? ` (${activeCount})` : ""}
        </button>
        <p className={styles.count} aria-live="polite">
          {results.length} {results.length === 1 ? "modelo" : "modelos"}
        </p>
        <label className={styles.sort}>
          <span>Ordenar</span>
          <select value={filters.sort} onChange={(event) => update({ sort: event.target.value as SortKey })}>
            {SORTS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <aside id="filtros" className={styles.panel} data-open={panelOpen} aria-label="Filtros">
        {!hideCategory && <fieldset className={styles.group}>
          <legend>Tipo</legend>
          {[
            { value: "" as const, label: "Todos" },
            { value: "grau" as const, label: "Óculos de grau" },
            { value: "sol" as const, label: "Óculos de sol" },
          ].map((option) => (
            <label key={option.value || "todos"} className={styles.option}>
              <input
                type="radio"
                name="categoria"
                checked={filters.category === option.value}
                onChange={() => update({ category: option.value })}
              />
              {option.label}
            </label>
          ))}
        </fieldset>}

        <fieldset className={styles.group}>
          <legend>Formato</legend>
          <div className={styles.chips}>
            {FRAME_SHAPES.map((shape) => (
              <label key={shape} className={styles.chip} data-checked={filters.shapes.includes(shape)}>
                <input
                  type="checkbox"
                  className="visually-hidden"
                  checked={filters.shapes.includes(shape)}
                  onChange={() => update({ shapes: toggle(filters.shapes, shape) })}
                />
                {shape}
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className={styles.group}>
          <legend>Material</legend>
          {MATERIALS.map((material) => (
            <label key={material} className={styles.option}>
              <input
                type="checkbox"
                checked={filters.materials.includes(material)}
                onChange={() => update({ materials: toggle(filters.materials, material) })}
              />
              <span className={styles.cap}>{material}</span>
            </label>
          ))}
        </fieldset>

        <fieldset className={styles.group}>
          <legend>Estilo</legend>
          {[
            { value: "" as const, label: "Todos" },
            { value: "feminino" as const, label: "Feminino" },
            { value: "masculino" as const, label: "Masculino" },
          ].map((option) => (
            <label key={option.value || "todos"} className={styles.option}>
              <input
                type="radio"
                name="publico"
                checked={filters.audience === option.value}
                onChange={() => update({ audience: option.value })}
              />
              {option.label}
            </label>
          ))}
          <p className={styles.hint}>Modelos unissex aparecem nos dois.</p>
        </fieldset>

        <fieldset className={styles.group}>
          <legend>Preço</legend>
          <label className={styles.option}>
            <input type="radio" name="preco" checked={!filters.maxPriceCents} onChange={() => update({ maxPriceCents: null })} />
            Qualquer valor
          </label>
          {PRICE_STEPS.map((cents) => (
            <label key={cents} className={styles.option}>
              <input
                type="radio"
                name="preco"
                checked={filters.maxPriceCents === cents}
                onChange={() => update({ maxPriceCents: cents })}
              />
              Até R$ {cents / 100}
            </label>
          ))}
        </fieldset>

        {(activeCount > 0 || filters.q) && (
          <button type="button" className={styles.clear} onClick={clearAll}>
            Limpar filtros
          </button>
        )}
      </aside>

      <section id="armacoes" className={styles.results} aria-label="Resultados">
        {results.length ? (
          <div className="product-grid">
            {results.map((product) => (
              <ProductCard key={product.slug} product={product} />
            ))}
          </div>
        ) : (
          <div className={styles.empty}>
            <h2>Nenhum modelo com esses filtros</h2>
            <p className="muted">Tente tirar algum filtro ou fale com a gente: temos muito mais modelos na loja.</p>
            <button type="button" className="btn btn-outline" onClick={clearAll}>
              Ver todos os modelos
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
