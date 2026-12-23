import type { Metadata, Viewport } from "next";
import { preu } from "@/lib/contenido";
import "./globals.css";

export const metadata: Metadata = {
  title: preu.nombre,
  description: preu.lema,
};

export const viewport: Viewport = {
  themeColor: "#1c3aa6",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
