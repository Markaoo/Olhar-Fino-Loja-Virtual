import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Painel da equipe",
  robots: { index: false, follow: false },
};

export default function EquipeLayout({ children }: { children: React.ReactNode }) {
  return children;
}
