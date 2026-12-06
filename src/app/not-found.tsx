import Link from "next/link";

export default function NotFound() {
  return (
    <div className="container section" style={{ textAlign: "center" }}>
      <span className="eyebrow">Página não encontrada</span>
      <h1>Essa página saiu do foco</h1>
      <p className="muted">O endereço pode ter mudado ou o modelo saiu do catálogo.</p>
      <Link href="/catalogo" className="btn btn-primary">
        Ir para o catálogo
      </Link>
    </div>
  );
}
