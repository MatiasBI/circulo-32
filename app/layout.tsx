import type { Metadata, Viewport } from "next";
import "@fontsource-variable/dm-sans";
import "./globals.css";
import { Providers } from "@/components/providers";
export const metadata: Metadata = {
  title: "Deck / 32 — Commander Challenge",
  description:
    "Tracker de Commander. 32 identidades de color por jugador, decks, listas de Moxfield y progreso del pod.",
  robots: { index: false, follow: false },
  openGraph: {
    title: "Deck / 32",
    description: "32 identidades. 32 decks.",
    locale: "es_AR",
    type: "website",
  },
  icons: { icon: "/icon.svg" },
};
export const viewport: Viewport = {
  themeColor: "#101316",
  width: "device-width",
  initialScale: 1,
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es-AR">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
