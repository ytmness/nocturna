import type { Metadata, Viewport } from "next";
import { Archivo, Anton, Cinzel, Cormorant_Garamond } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";
import { Toaster } from "sonner";
import { NativeShell } from "@/components/native/NativeShell";
import { NOCTURNA_LOGO_PATH, NOCTURNA_OG_IMAGE_PATH } from "@/lib/brand";
import { getAppUrl } from "@/lib/payments/config";

// Fuente principal para texto (según mockup)
const archivo = Archivo({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-archivo",
  display: "swap",
});

// Fuente para títulos impactantes (alternativa a Druk Wide)
const anton = Anton({
  subsets: ["latin"],
  weight: ["400"],
  variable: "--font-anton",
  display: "swap",
});

// Fuente gótica/vintage para hero dramático
const cinzel = Cinzel({
  subsets: ["latin"],
  weight: ["400", "700", "900"],
  variable: "--font-cinzel",
  display: "swap",
});

// Serif elegante — wordmark y headings cinematográficos
const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  variable: "--font-cormorant",
  display: "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  // Necesario para que env(safe-area-inset-*) devuelva valores reales
  // bajo el notch y la home indicator dentro de la app iOS.
  viewportFit: "cover",
  themeColor: "#5B8DEF",
};

const siteUrl = getAppUrl().startsWith("http")
  ? getAppUrl()
  : "https://nocturna.live";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Nocturna",
    template: "%s | Nocturna",
  },
  description: "Boletos y eventos Nocturna — compra entradas en línea.",
  keywords: ["boletos", "eventos", "Nocturna", "tickets"],
  authors: [{ name: "Nocturna" }],
  manifest: "/manifest.json",
  themeColor: "#5B8DEF",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Nocturna",
  },
  openGraph: {
    title: "Nocturna",
    description: "Boletos y eventos Nocturna — compra entradas en línea.",
    type: "website",
    siteName: "Nocturna",
    locale: "es_MX",
    url: "/",
    images: [
      {
        url: NOCTURNA_OG_IMAGE_PATH,
        width: 1200,
        height: 630,
        alt: "Nocturna — eventos y boletos",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Nocturna",
    description: "Boletos y eventos Nocturna — compra entradas en línea.",
    images: [NOCTURNA_OG_IMAGE_PATH],
  },
  icons: {
    icon: NOCTURNA_LOGO_PATH,
    apple: NOCTURNA_LOGO_PATH,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es-MX" className={`${archivo.variable} ${anton.variable} ${cinzel.variable} ${cormorant.variable}`} suppressHydrationWarning>
      <body className={`${archivo.className} antialiased`}>
        <Providers>
          <NativeShell />
          {children}
          <Toaster richColors position="top-right" />
        </Providers>
      </body>
    </html>
  );
}

