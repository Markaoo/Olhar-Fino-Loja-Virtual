import { allow } from "@/lib/rate-limit";
import { leadStatus, ordersDbConfigured, staffPanel, staffUserId } from "@/lib/orders-db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/*
 * Painel da equipe (/equipe): funil de vendas e leads do checkout.
 * Login do Supabase (o mesmo do sistema interno); o papel (gerente ou atendente)
 * é conferido dentro das funções do banco.
 */

async function user(request: Request) {
  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  return token ? staffUserId(token) : null;
}

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function GET(request: Request) {
  if (!allow("equipe", request, 120, 600000)) return json({ error: "Muitas tentativas. Espere alguns minutos." }, 429);
  if (!ordersDbConfigured()) return json({ error: "Banco não configurado." }, 503);
  const id = await user(request);
  if (!id) return json({ error: "Entre de novo." }, 401);
  const days = Number(new URL(request.url).searchParams.get("dias")) || 7;
  try {
    return json(await staffPanel(id, days));
  } catch (error) {
    const denied = error instanceof Error && /Sem permissão/.test(error.message);
    return json({ error: denied ? "Seu usuário não tem acesso ao painel (só gerente ou atendente)." : "Não deu para carregar agora." }, denied ? 403 : 503);
  }
}

export async function POST(request: Request) {
  if (!allow("equipe", request, 120, 600000)) return json({ error: "Muitas tentativas." }, 429);
  const id = await user(request);
  if (!id) return json({ error: "Entre de novo." }, 401);
  const body = (await request.json().catch(() => null)) as { lead?: unknown; status?: unknown } | null;
  const uuid = /^[0-9a-f-]{36}$/;
  if (typeof body?.lead !== "string" || !uuid.test(body.lead) || (body.status !== "aberto" && body.status !== "contatado" && body.status !== "descartado"))
    return json({ error: "Pedido inválido." }, 400);
  try {
    await leadStatus(id, body.lead, body.status);
    return json({ ok: true });
  } catch {
    return json({ error: "Não deu para salvar." }, 503);
  }
}
