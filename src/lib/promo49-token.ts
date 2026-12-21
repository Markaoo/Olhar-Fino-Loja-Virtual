import { createHmac, timingSafeEqual } from "node:crypto";
import { PROMO49_MS } from "./promo49";

/*
 * Relógio da oferta R$ 49, só no servidor. O cookie guarda a hora em que a
 * pessoa entrou na oferta, assinada com HMAC: o navegador não consegue mudar a
 * hora para ganhar mais tempo. O cookie dura 30 dias, então o F5 (ou voltar
 * depois) não recomeça a contagem. A chave vem de PROMO_SECRET ou, se não
 * existir, é derivada da chave secreta do Supabase (nunca vai para o navegador).
 */
export const PROMO49_COOKIE = "of_p49";
const MAX_AGE_S = 30 * 24 * 3600;

function key(): string | null {
  const base = process.env.PROMO_SECRET || process.env.SUPABASE_SECRET_KEY;
  if (base) return createHmac("sha256", base).update("olharfino:promo49:v1").digest("hex");
  // Sem segredo (só no computador de desenvolvimento): chave fixa, nunca em produção.
  return process.env.VERCEL_ENV ? null : "dev-only-promo49";
}

const sign = (start: number, k: string) => createHmac("sha256", k).update(String(start)).digest("base64url");

/** Lê o cookie e devolve a hora de início, ou null se não existe ou foi mexido. */
export function readPromo49Start(cookieHeader: string | null): number | null {
  const k = key();
  if (!k || !cookieHeader) return null;
  const raw = cookieHeader
    .split(";")
    .map((c) => c.trim())
    .find((c) => c.startsWith(`${PROMO49_COOKIE}=`))
    ?.slice(PROMO49_COOKIE.length + 1);
  if (!raw) return null;
  const [startText, sig] = decodeURIComponent(raw).split(".");
  const start = Number(startText);
  if (!Number.isSafeInteger(start) || !sig) return null;
  const expected = Buffer.from(sign(start, k));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  // Início no futuro: cookie inválido.
  if (start > Date.now() + 60_000) return null;
  return start;
}

export const promo49EndsAt = (start: number) => start + PROMO49_MS;

/** Cabeçalho Set-Cookie para um relógio que começa agora; null sem chave. */
export function newPromo49Cookie(start: number, secure: boolean): string | null {
  const k = key();
  if (!k) return null;
  const value = encodeURIComponent(`${start}.${sign(start, k)}`);
  return `${PROMO49_COOKIE}=${value}; Path=/; Max-Age=${MAX_AGE_S}; HttpOnly; SameSite=Lax${secure ? "; Secure" : ""}`;
}
