// Dados públicos da loja (README). Nada aqui pode ser dado de cliente.
export const store = {
  name: "Óticas Olhar Fino",
  shortName: "Olhar Fino",
  address: {
    street: "Rua Barão de Jundiaí, 149, loja 01",
    district: "Lapa",
    city: "São Paulo",
    state: "SP",
    postalCode: "05073-010",
  },
  // Ponto e horário do Perfil da Empresa no Google (conferidos em 27/12/2026). Mudou lá, mude aqui.
  geo: { lat: -23.5245638, lng: -46.7060414 },
  hours: [
    { label: "Segunda a sexta", days: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"], opens: "09:30", closes: "18:00" },
    { label: "Sábado", days: ["Saturday"], opens: "09:30", closes: "15:00" },
  ],
  // Exigidos pelo Decreto 7.962/2013 em lojas online. Preencher com os dados oficiais (aparecem no rodapé).
  legalName: "" as string,
  cnpj: "" as string,
  whatsapp: "5511978900948",
  whatsappDisplay: "(11) 97890-0948",
  instagram: "oticasolharfino",
  // Abre a ficha da loja no Google Maps (com avaliações), não só o endereço.
  mapsUrl: "https://www.google.com/maps?cid=2684938370682378776",
  wazeUrl: "https://waze.com/ul?ll=-23.5245638%2C-46.7060414&navigate=yes",
  appleMapsUrl: "https://maps.apple.com/?daddr=" + encodeURIComponent("Rua Barão de Jundiaí, 149, Lapa, São Paulo - SP, 05073-010"),
} as const;

export function whatsappLink(message?: string): string {
  const base = `https://wa.me/${store.whatsapp}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}
