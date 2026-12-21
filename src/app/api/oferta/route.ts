import { NextResponse } from "next/server";
import { newPromo49Cookie, promo49EndsAt, readPromo49Start } from "@/lib/promo49-token";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/*
 * Relógio da oferta R$ 49.
 * GET: diz quando a oferta desta pessoa termina (endsAt) ou null se ela nunca entrou.
 * POST: começa o relógio agora, só se ainda não existe um. Um relógio que já
 * acabou continua acabado: entrar de novo na página não dá mais 20 minutos.
 * `now` é a hora do servidor, para o navegador acertar o próprio relógio.
 */
const reply = (endsAt: number | null, setCookie?: string) => {
  const res = NextResponse.json({ endsAt, now: Date.now() }, { headers: { "Cache-Control": "no-store" } });
  if (setCookie) res.headers.append("Set-Cookie", setCookie);
  return res;
};

export async function GET(request: Request) {
  const start = readPromo49Start(request.headers.get("cookie"));
  return reply(start === null ? null : promo49EndsAt(start));
}

export async function POST(request: Request) {
  const existing = readPromo49Start(request.headers.get("cookie"));
  if (existing !== null) return reply(promo49EndsAt(existing));
  const start = Date.now();
  const cookie = newPromo49Cookie(start, new URL(request.url).protocol === "https:");
  if (!cookie) return reply(null);
  return reply(promo49EndsAt(start), cookie);
}
