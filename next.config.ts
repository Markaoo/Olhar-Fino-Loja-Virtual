import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  // A câmera fica liberada só para o próprio site (provador virtual).
  { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=(), payment=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  // Política de conteúdo enxuta: sem plugins, sem <base> trocado, sem formulário enviado
  // para fora e sem o site dentro de iframe de terceiros. Scripts seguem o padrão do Next.
  {
    key: "Content-Security-Policy",
    value: "object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; upgrade-insecure-requests",
  },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  images: {
    // A cota grátis de otimização de imagens da Vercel acabou em 17/12/2026 (resposta 402, fotos quebradas).
    // As fotos já são leves (produtos até ~175 KB, campanha em WebP), então saem direto dos arquivos.
    // Para voltar a otimizar: tirar esta linha (exige plano pago ou cota renovada na Vercel).
    unoptimized: true,
    // 90 só para a campanha da home, que precisa de nitidez máxima; o resto usa 75.
    qualities: [75, 90],
    formats: ["image/avif", "image/webp"],
    // Fotos dos produtos no Supabase Storage (bucket público "produtos").
    remotePatterns: [{ protocol: "https", hostname: "jorwkvoimwfkwylstjbc.supabase.co", pathname: "/storage/v1/object/public/produtos/**" }],
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // Motor do provador (~19 MB): guardado no navegador por uma semana.
      { source: "/provador/mediapipe/:file*", headers: [{ key: "Cache-Control", value: "public, max-age=604800" }] },
    ];
  },
};

export default nextConfig;
