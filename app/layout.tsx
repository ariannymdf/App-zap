import type { Metadata, Viewport } from "next";
import { marca } from "@/lib/contenido";
import "./globals.css";

export const metadata: Metadata = {
  title: marca.nombre,
  description: `${marca.lema}. ${marca.bajada}`,
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
