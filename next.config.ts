import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  // A câmera fica liberada só para o próprio site (provador virtual).
  { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  images: {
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
