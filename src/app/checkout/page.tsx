import { CheckoutForm } from "@/components/CheckoutForm";
import { mercadoPagoConfigured } from "@/lib/mercadopago";

// Lê a configuração do Mercado Pago a cada acesso (modo de teste ou pagamento real).
export const dynamic = "force-dynamic";

export default function CheckoutPage() {
  return <CheckoutForm live={mercadoPagoConfigured()} />;
}
