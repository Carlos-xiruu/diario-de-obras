import withPWAInit from "@ducanh2912/next-pwa";

const withPWA = withPWAInit({
  dest: "public",
  cacheOnFrontEndNav: true,
  aggressiveFrontEndNavCaching: true,
  reloadOnOnline: true,
  disable: process.env.NODE_ENV === "development", // O Service Worker só ativa na Vercel para não atrapalhar seus testes locais
  extendDefaultRuntimeCaching: true,
  workboxOptions: {
    runtimeCaching: [
      {
        // PDFs vão sempre direto ao servidor: o cache padrão de /api/ desiste após 10 s e guardaria relatórios por 24 h.
        urlPattern: ({ url, sameOrigin }) => sameOrigin && (url.pathname.startsWith("/api/relatorios/") || /^\/api\/obras\/[^/]+\/relatorios\//.test(url.pathname)),
        handler: "NetworkOnly",
        method: "GET",
      },
    ],
  },
});

/** @type {import('next').NextConfig} */
const nextConfig = {
  turbopack: {},
  allowedDevOrigins: ['127.0.0.1'],
};

export default withPWA(nextConfig);
