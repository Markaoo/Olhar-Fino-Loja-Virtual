// Dados públicos da loja (README). Nada aqui pode ser dado de cliente.
export const store = {
  name: "Óticas Olhar Fino",
  shortName: "Olhar Fino",
  address: {
    street: "Rua Barão de Jundiaí, 149, loja 01",
    district: "Lapa",
    city: "São Paulo",
    state: "SP",
  },
  // Exigidos pelo Decreto 7.962/2013 em lojas online. Preencher com os dados oficiais (aparecem no rodapé).
  legalName: "" as string,
  cnpj: "" as string,
  whatsapp: "5511978900948",
  whatsappDisplay: "(11) 97890-0948",
  instagram: "oticasolharfino",
  mapsUrl:
    "https://www.google.com/maps/search/?api=1&query=" +
    encodeURIComponent("Rua Barão de Jundiaí, 149, Lapa, São Paulo - SP"),
} as const;

export function whatsappLink(message?: string): string {
  const base = `https://wa.me/${store.whatsapp}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}
