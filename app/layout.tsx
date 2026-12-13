import type { Metadata, Viewport } from "next";
import "./globals.css";
import Navbar from "./components/Navbar";
import { SincronizadorOffline } from "./components/SincronizadorOffline";


export const metadata: Metadata = {
  title: 'Diário de Obras',
  description: 'Gestão de Montagem de Pré-Moldados',
  manifest: '/manifest.json',
  openGraph: {
    title: 'Diário de Obras - Registro de Montagem',
    description: 'Clique para visualizar o relatório detalhado.',
    images: [
      {
        url: '/og-image.png',
        width: 800,
        height: 600,
        alt: 'Capa do Diário de Obras',
      },
    ],
  },
};

export const viewport: Viewport = {
  themeColor: '#070d18',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR">
      <body className="min-h-screen bg-canvas font-sans text-ink">
        <Navbar />
        {children}
        <SincronizadorOffline />
      </body>
    </html>
  );
}
