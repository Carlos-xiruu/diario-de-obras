import withPWAInit from "@ducanh2912/next-pwa";

// O plugin de PWA gera o service worker via webpack: por isso o script "build" usa `next build --webpack`.
const withPWA = withPWAInit({
  dest: "public",
  cacheOnFrontEndNav: true,
  aggressiveFrontEndNavCaching: true,
  // Recarregar ao reconectar apagaria um diário em preenchimento e interromperia a sincronização da fila offline.
  reloadOnOnline: false,
  disable: process.env.NODE_ENV === "development", // O Service Worker só ativa na Vercel para não atrapalhar seus testes locais
  extendDefaultRuntimeCaching: true,
  workboxOptions: {
    runtimeCaching: [
      {
        // Rotas de API (PDFs, prévias de importação) vão sempre direto ao servidor: nada de relatório ou dado de obra em cache.
        urlPattern: ({ url, sameOrigin }) => sameOrigin && url.pathname.startsWith("/api/"),
        handler: "NetworkOnly",
        method: "GET",
      },
      {
        // Supabase sem cache: saldo de peças e sessão precisam vir sempre do servidor. O catálogo offline é guardado pelo próprio app.
        urlPattern: ({ url, sameOrigin }) => !sameOrigin && !/^fonts\.(gstatic|googleapis)\.com$/.test(url.hostname),
        handler: "NetworkOnly",
      },
      {
        // A tela de novo diário é a mesma para qualquer obra (a obra vem da query): abre offline mesmo para obra não visitada.
        urlPattern: ({ request, url, sameOrigin }) => sameOrigin && request.mode === "navigate" && url.pathname === "/diario",
        handler: "NetworkFirst",
        options: {
          cacheName: "diario-page",
          networkTimeoutSeconds: 8,
          matchOptions: { ignoreSearch: true },
          expiration: { maxEntries: 8, maxAgeSeconds: 7 * 24 * 60 * 60 },
        },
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
