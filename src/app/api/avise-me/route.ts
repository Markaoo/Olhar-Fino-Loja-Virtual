import { requestFrame } from "@/lib/orders-db";
import { allow } from "@/lib/rate-limit";

export async function POST(request: Request) {
  if (!allow("avise-me", request, 10, 600000)) return Response.json({}, { status: 429 });
  if (!request.headers.get("content-type")?.startsWith("application/json") ||
      Number(request.headers.get("content-length")) > 1024) return Response.json({}, { status: 400 });
  const data = await request.json().catch(() => null);
  if (typeof data?.phone !== "string" || typeof data.variant !== "string" ||
      !/^[a-z0-9-]{1,160}$/.test(data.variant) || data.consent !== true) return Response.json({}, { status: 400 });
  const phone = data.phone.replace(/\D/g, "").replace(/^55(?=\d{11}$)/, "");
  if (!/^[1-9]\d9\d{8}$/.test(phone)) return Response.json({}, { status: 422 });
  try {
    const ok = await requestFrame(data.variant, phone);
    return Response.json({ ok }, { status: ok ? 200 : 409 });
  } catch {
    return Response.json({}, { status: 503 });
  }
}
