"use client";

import { useCallback, useEffect, useState } from "react";
import { useCatalog } from "@/components/CatalogProvider";
import { formatPrice } from "@/lib/format";
import { HINTS, biggestDrop, funnelRows, leadMessage } from "@/lib/funnel";
import styles from "./equipe.module.css";

/*
 * Painel da equipe: onde os clientes param e quem deixou o WhatsApp sem terminar a compra.
 * Login com o mesmo e-mail e senha do sistema interno (Supabase Auth).
 * O token fica só nesta aba (sessionStorage).
 */

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";
const TOKEN_KEY = "olharfino:equipe:token";

type Lead = {
  id: string; created_at: string; name: string; phone: string; email: string | null;
  cart: { name: string; color: string; totalCents: number }[]; total_cents: number; step: string;
  source: string | null; campaign: string | null; status: string; contacted_at: string | null; order_ref: string | null; comprou: boolean;
};
type Panel = {
  days: number;
  funnel: Record<string, number>;
  sources: {
    origem: string; campanha: string; conteudo?: string; visitas: number; produto: number; carrinho: number; checkout: number; pedidos: number;
    tempo_mediano?: number | null; rolou_metade?: number;
  }[];
  visits?: {
    inicio: string; origem: string; conteudo: string | null; aparelho: string | null; entrada: string | null;
    paginas: number; segundos: number | null; rolagem: number | null; ate_onde: string;
  }[];
  products: { slug: string; vistas: number; carrinho: number }[];
  daily: { dia: string; visitas: number; checkout: number; pedidos: number }[];
  orders: { criados: number; pagos: number; receita_cents: number };
  leads: Lead[];
};

const pct = (v: number | null) => (v === null ? "—" : `${v.toLocaleString("pt-BR")}%`);
const when = (iso: string) => new Date(iso).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
const duration = (s: number | null | undefined) =>
  s === null || s === undefined ? "—" : s < 60 ? `${s} s` : `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, "0")} s`;
const phoneLabel =(p: string) => `(${p.slice(0, 2)}) ${p.slice(2, 7)}-${p.slice(7)}`;

export default function EquipePage() {
  const catalog = useCatalog();
  const [token, setToken] = useState<string | null>(null);
  const [days, setDays] = useState(7);
  const [panel, setPanel] = useState<Panel | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [filter, setFilter] = useState<"abertos" | "todos">("abertos");

  useEffect(() => {
    try {
      setToken(sessionStorage.getItem(TOKEN_KEY));
    } catch {
      /* sem armazenamento */
    }
  }, []);

  const load = useCallback(async () => {
    if (!token) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/equipe?dias=${days}`, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
      const data = await res.json();
      if (res.status === 401) {
        sessionStorage.removeItem(TOKEN_KEY);
        setToken(null);
        setError("Sua sessão expirou. Entre de novo.");
        return;
      }
      if (!res.ok) throw new Error(data.error);
      setPanel(data as Panel);
      setError("");
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : "Não deu para carregar.");
    } finally {
      setBusy(false);
    }
  }, [token, days]);

  useEffect(() => {
    void load();
  }, [load]);

  const login = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
        method: "POST",
        headers: { apikey: SUPABASE_KEY, "Content-Type": "application/json" },
        body: JSON.stringify({ email: form.get("email"), password: form.get("senha") }),
      });
      const data = (await res.json()) as { access_token?: string };
      if (!res.ok || !data.access_token) throw new Error();
      sessionStorage.setItem(TOKEN_KEY, data.access_token);
      setToken(data.access_token);
    } catch {
      setError("E-mail ou senha não conferem.");
    } finally {
      setBusy(false);
    }
  };

  const setStatus = async (lead: Lead, status: "contatado" | "descartado" | "aberto") => {
    if (!token) return;
    setPanel((p) => (p ? { ...p, leads: p.leads.map((l) => (l.id === lead.id ? { ...l, status } : l)) } : p));
    await fetch("/api/equipe", { method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify({ lead: lead.id, status }) }).catch(() => {});
  };

  if (!SUPABASE_URL || !SUPABASE_KEY) return <div className="container section"><h1>Painel da equipe</h1><p>Falta configurar o login (NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY).</p></div>;

  if (!token)
    return (
      <div className="container section">
        <h1>Painel da equipe</h1>
        <form className={styles.login} onSubmit={login}>
          <p className="muted">Entre com o mesmo e-mail e senha do sistema da loja.</p>
          <label>
            E-mail
            <input name="email" type="email" autoComplete="username" required />
          </label>
          <label>
            Senha
            <input name="senha" type="password" autoComplete="current-password" required />
          </label>
          {error && <p className={styles.error} role="alert">{error}</p>}
          <button className="btn btn-primary" disabled={busy}>{busy ? "Entrando..." : "Entrar"}</button>
        </form>
      </div>
    );

  const rows = panel ? funnelRows(panel.funnel) : [];
  const drop = biggestDrop(rows);
  const top = rows[0]?.count || 1;
  const productName = (slug: string) => catalog.find((p) => p.slug === slug)?.name ?? slug;
  const leads = (panel?.leads ?? []).filter((l) => filter === "todos" || (l.status === "aberto" && !l.comprou));

  return (
    <div className="container section">
      <div className={styles.head}>
        <h1>Painel da equipe</h1>
        <div className={styles.tools}>
          <label>
            Período{" "}
            <select value={days} onChange={(e) => setDays(Number(e.target.value))}>
              <option value={1}>Hoje e ontem</option>
              <option value={7}>7 dias</option>
              <option value={30}>30 dias</option>
              <option value={90}>90 dias</option>
            </select>
          </label>
          <button type="button" className="btn btn-outline" onClick={() => void load()} disabled={busy}>{busy ? "Atualizando..." : "Atualizar"}</button>
          <button type="button" className="btn btn-outline" onClick={() => { sessionStorage.removeItem(TOKEN_KEY); setToken(null); setPanel(null); }}>Sair</button>
        </div>
      </div>
      {error && <p className={styles.error} role="alert">{error}</p>}

      {panel && (
        <>
          <section className={styles.kpis} aria-label="Resumo">
            <div><strong>{panel.funnel.page_view ?? 0}</strong><span>visitas</span></div>
            <div><strong>{panel.funnel.begin_checkout ?? 0}</strong><span>começaram o checkout</span></div>
            <div><strong>{panel.orders.criados}</strong><span>pedidos gerados</span></div>
            <div><strong>{panel.orders.pagos}</strong><span>pedidos pagos · {formatPrice(panel.orders.receita_cents)}</span></div>
            <div><strong>{(panel.funnel.page_view ?? 0) > 0 ? pct(Math.round((panel.orders.pagos / panel.funnel.page_view) * 1000) / 10) : "—"}</strong><span>conversão (pagos ÷ visitas)</span></div>
          </section>

          <section className={styles.card}>
            <h2>Onde os clientes param</h2>
            <ol className={styles.funnel}>
              {rows.map((r) => (
                <li key={r.key} data-worst={drop?.key === r.key}>
                  <span className={styles.label}>{r.label}</span>
                  <span className={styles.bar}><i style={{ width: `${Math.max(2, (r.count / top) * 100)}%` }} /></span>
                  <span className={styles.num}>{r.count}</span>
                  <span className={styles.rate} title="Da etapa anterior">{r.fromPrev === null ? "" : pct(r.fromPrev)}</span>
                </li>
              ))}
            </ol>
            <p className="muted small">
              Cada número é de visitas diferentes no período. A porcentagem é de quem passou da etapa anterior. Também usaram o provador: {panel.funnel.tryon_start ?? 0} · clicaram no WhatsApp: {panel.funnel.whatsapp_click ?? 0}.
            </p>
            {drop && (
              <p className={styles.alert}>
                <strong>Maior perda agora:</strong> só {pct(drop.fromPrev)} chegam em “{drop.label.toLowerCase()}”. {HINTS[drop.key]}
              </p>
            )}
          </section>

          <section className={styles.card}>
            <h2>Quem deixou o WhatsApp e não terminou</h2>
            <div className={styles.tabs}>
              <button type="button" data-on={filter === "abertos"} onClick={() => setFilter("abertos")}>Para chamar</button>
              <button type="button" data-on={filter === "todos"} onClick={() => setFilter("todos")}>Todos (30 dias)</button>
            </div>
            {leads.length === 0 ? (
              <p className="muted">Ninguém para chamar agora.</p>
            ) : (
              <ul className={styles.leads}>
                {leads.map((l) => (
                  <li key={l.id} data-status={l.comprou || l.status === "convertido" ? "convertido" : l.status}>
                    <div>
                      <strong>{l.name}</strong> · {phoneLabel(l.phone)}
                      <small>
                        {when(l.created_at)} · {l.cart.map((c) => `${c.name} (${c.color})`).join(", ") || "carrinho"} · {formatPrice(l.total_cents)}
                        {l.source ? ` · veio de ${l.source}${l.campaign ? ` / ${l.campaign}` : ""}` : ""} · parou em {l.step === "dados" ? "dados" : l.step === "endereco" ? "endereço" : "pagamento"}
                      </small>
                      {(l.comprou || l.status === "convertido") && <small className={styles.ok}>Comprou{l.order_ref ? ` (pedido ${l.order_ref})` : ""}</small>}
                      {l.status === "contatado" && <small>Já chamado{l.contacted_at ? ` em ${when(l.contacted_at)}` : ""}</small>}
                    </div>
                    <div className={styles.actions}>
                      <a className="btn btn-primary" href={`https://wa.me/55${l.phone}?text=${encodeURIComponent(leadMessage(l.name, l.cart))}`} target="_blank" rel="noopener noreferrer" onClick={() => void setStatus(l, "contatado")}>
                        Chamar no WhatsApp
                      </a>
                      {l.status !== "descartado" ? (
                        <button type="button" className="btn btn-outline" onClick={() => void setStatus(l, "descartado")}>Descartar</button>
                      ) : (
                        <button type="button" className="btn btn-outline" onClick={() => void setStatus(l, "aberto")}>Reabrir</button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
            <p className="muted small">Chame uma vez só, de preferência na primeira hora. Se a pessoa pedir para não receber mais, clique em Descartar. Os contatos somem sozinhos em 30 dias.</p>
          </section>

          <section className={styles.grid2}>
            <div className={styles.card}>
              <h2>De onde vêm</h2>
              <table className={styles.table}>
                <thead><tr><th>Origem</th><th>Visitas</th><th title="Metade das visitas ficou até este tempo">Tempo</th><th title="Viram pelo menos metade da página">Rolou ½</th><th>Produto</th><th>Carrinho</th><th>Checkout</th><th>Pedidos</th></tr></thead>
                <tbody>
                  {panel.sources.map((s) => (
                    <tr key={s.origem + s.campanha + (s.conteudo ?? "")}>
                      <td>{s.origem}{s.campanha ? <small> {s.campanha}</small> : null}{s.conteudo ? <small> · {s.conteudo}</small> : null}</td>
                      <td>{s.visitas}</td><td>{duration(s.tempo_mediano)}</td><td>{s.rolou_metade ?? "—"}</td>
                      <td>{s.produto}</td><td>{s.carrinho}</td><td>{s.checkout}</td><td>{s.pedidos}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="muted small">Tempo: metade das visitas ficou até esse tempo com o site na tela. Rolou ½: quantas viram pelo menos metade da página.</p>
            </div>
            <div className={styles.card}>
              <h2>Armações mais vistas</h2>
              <table className={styles.table}>
                <thead><tr><th>Armação</th><th>Vistas</th><th>Carrinho</th></tr></thead>
                <tbody>
                  {panel.products.map((p) => (
                    <tr key={p.slug}><td>{productName(p.slug)}</td><td>{p.vistas}</td><td>{p.carrinho}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {panel.visits && panel.visits.length > 0 && (
            <section className={styles.card}>
              <h2>Últimas visitas</h2>
              <table className={styles.table}>
                <thead><tr><th>Quando</th><th>Origem</th><th>Entrou por</th><th>Páginas</th><th>Tempo</th><th>Viu da página</th><th>Até onde foi</th></tr></thead>
                <tbody>
                  {panel.visits.map((v, i) => (
                    <tr key={v.inicio + i}>
                      <td>{when(v.inicio)}</td>
                      <td>{v.origem}{v.conteudo ? <small> {v.conteudo}</small> : null}{v.aparelho ? <small> · {v.aparelho}</small> : null}</td>
                      <td>{v.entrada ?? "—"}</td><td>{v.paginas}</td><td>{duration(v.segundos)}</td>
                      <td>{v.rolagem === null ? "—" : `${v.rolagem}%`}</td><td>{v.ate_onde}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="muted small">Sem nome nem telefone: cada linha é uma visita anônima. Tempo e rolagem valem a partir de 17/12, fim da tarde.</p>
            </section>
          )}

          <section className={styles.card}>
            <h2>Dia a dia</h2>
            <table className={styles.table}>
              <thead><tr><th>Dia</th><th>Visitas</th><th>Checkout</th><th>Pedidos</th></tr></thead>
              <tbody>
                {panel.daily.map((d) => (
                  <tr key={d.dia}><td>{d.dia}</td><td>{d.visitas}</td><td>{d.checkout}</td><td>{d.pedidos}</td></tr>
                ))}
              </tbody>
            </table>
          </section>
        </>
      )}
    </div>
  );
}
