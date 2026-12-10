/*
 * Limite simples de chamadas por IP, em memória. SÓ PARA O SERVIDOR.
 * Cada instância da Vercel tem a sua contagem, então isto segura robôs e
 * cliques repetidos, não um ataque distribuído. A barreira definitiva de
 * pedidos fica no banco (gatilho store.online_orders_throttle).
 */

type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();
const MAX_KEYS = 5000;

export function clientIp(request: Request): string {
  const h = request.headers;
  return (
    h.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() ||
    h.get("x-real-ip")?.trim() ||
    h.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "desconhecido"
  );
}

/** true = pode seguir; false = passou do limite nesta janela. */
export function allow(scope: string, request: Request, limit: number, windowMs: number): boolean {
  const now = Date.now();
  if (buckets.size > MAX_KEYS) {
    for (const [key, bucket] of buckets) if (bucket.resetAt <= now) buckets.delete(key);
    if (buckets.size > MAX_KEYS) buckets.clear();
  }
  const key = `${scope}:${clientIp(request)}`;
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  bucket.count += 1;
  return bucket.count <= limit;
}
