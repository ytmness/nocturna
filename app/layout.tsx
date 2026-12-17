import type { Metadata, Viewport } from "next";
import { Archivo, Anton, Cinzel, Cormorant_Garamond } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";
import { Toaster } from "sonner";
import { NativeShell } from "@/components/native/NativeShell";
import {
  NOCTURNA_FAVICON_PATH,
  NOCTURNA_ICON_PATH,
  NOCTURNA_OG_IMAGE_PATH,
} from "@/lib/brand";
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
  themeColor: "#0A0A0A",
};

const siteUrl = getAppUrl().startsWith("http")
  ? getAppUrl()
  : "https://nocturna.live";

const SITE_DESCRIPTION =
  "Nocturna — boletos para bares y antros en México. Paga con CoDi y pide en la barra desde tu celular.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  applicationName: "Nocturna",
  title: {
    default: "Nocturna",
    template: "%s | Nocturna",
  },
  description: SITE_DESCRIPTION,
  keywords: [
    "Nocturna",
    "boletos",
    "eventos",
    "bares",
    "antros",
    "CoDi",
    "México",
  ],
  authors: [{ name: "Nocturna" }],
  creator: "Nocturna",
  publisher: "Nocturna",
  manifest: "/manifest.json",
  themeColor: "#0A0A0A",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Nocturna",
  },
  openGraph: {
    title: "Nocturna",
    description: SITE_DESCRIPTION,
    type: "website",
    siteName: "Nocturna",
    locale: "es_MX",
    url: "/",
    images: [
      {
        url: NOCTURNA_OG_IMAGE_PATH,
        width: 1200,
        height: 630,
        alt: "NOCTURNA — Despierta en un sueño",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Nocturna",
    description: SITE_DESCRIPTION,
    images: [NOCTURNA_OG_IMAGE_PATH],
  },
  icons: {
    icon: [
      { url: NOCTURNA_FAVICON_PATH, sizes: "32x32", type: "image/png" },
      { url: NOCTURNA_ICON_PATH, sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: NOCTURNA_ICON_PATH, sizes: "512x512", type: "image/png" }],
    shortcut: NOCTURNA_FAVICON_PATH,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "Nocturna",
    url: siteUrl,
    logo: `${siteUrl.replace(/\/$/, "")}/assets/nocturna-logo.png`,
    description: SITE_DESCRIPTION,
  };

  return (
    <html lang="es-MX" className={`${archivo.variable} ${anton.variable} ${cinzel.variable} ${cormorant.variable}`} suppressHydrationWarning>
      <body className={`${archivo.className} antialiased`}>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <Providers>
          <NativeShell />
          {children}
          <Toaster richColors position="top-right" />
        </Providers>
      </body>
    </html>
  );
}

