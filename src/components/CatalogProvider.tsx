"use client";

import { createContext, useContext } from "react";
import { localProducts, type Product } from "@/lib/catalog";

/*
 * Entrega ao navegador o catálogo que o servidor leu do banco (layout raiz),
 * para o carrinho, o checkout e o cabeçalho usarem os mesmos produtos e preços.
 */
const CatalogContext = createContext<Product[]>(localProducts);

export function CatalogProvider({ products, children }: { products: Product[]; children: React.ReactNode }) {
  return <CatalogContext.Provider value={products}>{children}</CatalogContext.Provider>;
}

export const useCatalog = () => useContext(CatalogContext);
