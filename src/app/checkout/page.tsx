import { CheckoutForm } from "@/components/CheckoutForm";
import { mercadoPagoConfigured } from "@/lib/mercadopago";
import { shippingConfig } from "@/lib/melhor-envio";
import { ordersDbConfigured } from "@/lib/orders-db";

// Lê a configuração do Mercado Pago a cada acesso (modo de teste ou pagamento real).
export const dynamic = "force-dynamic";

export default function CheckoutPage() {
  const live = mercadoPagoConfigured();
  return <CheckoutForm live={live} shippingEnabled={Boolean(shippingConfig())} photoEnabled={live && ordersDbConfigured()} />;
}
