import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { OrderStatus } from "@/components/OrderStatus";

export const metadata: Metadata = { title: "Seu pedido" };
export const dynamic = "force-dynamic";

export default async function OrderPage({ params }: { params: Promise<{ ref: string }> }) {
  const { ref } = await params;
  if (!/^OF\d{6}-[A-Z0-9]{5}$/.test(ref)) notFound();
  return <OrderStatus orderRef={ref} />;
}
