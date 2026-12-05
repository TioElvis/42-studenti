import type { Metadata, Viewport } from "next";

import "./globals.css";
import { ThemeProvider, themeInitScript } from "@/providers/theme-provider";
import { I18nProvider } from "@/providers/i18n-provider";
import { AuthProvider } from "@/providers/auth-provider";
import { RealtimeProvider } from "@/providers/realtime";
import { AppFrame } from "@/components/app-frame";
import { OG_IMAGES, SITE_URL } from "@/lib/site";

const TITLE = "42 Studenti — Il portale non ufficiale degli studenti di 42 Roma";
const DESCRIPTION =
  "Il portale degli studenti di 42 Roma: La Bacheca, Eventi e Club. Codice, peer learning e 'na birra dopo er push. Questa non è la web app ufficiale della rete 42: è solo una web app per la community di 42 Roma.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: TITLE,
  description: DESCRIPTION,
  applicationName: "42 Studenti",
  // The favicon is src/app/favicon.ico, which Next links by itself.
  icons: { apple: "/icons/apple-touch-icon.png" },
  appleWebApp: { capable: true, title: "42 Studenti" },
  keywords: ["42 Studenti", "42 Roma", "studenti 42 Roma", "eventi 42 Roma", "peer learning"],
  openGraph: {
    type: "website",
    locale: "it_IT",
    siteName: "42 Studenti",
    title: TITLE,
    description: DESCRIPTION,
    images: OG_IMAGES,
  },
  twitter: { card: "summary_large_image", images: [OG_IMAGES[0]!.url] },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0b0d0e",
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="it" data-theme="classic" suppressHydrationWarning>
      <head>
        {/* Apply the stored theme before paint to avoid a flash. */}
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body>
        <ThemeProvider>
          <I18nProvider>
            <AuthProvider>
              <RealtimeProvider>
                <AppFrame>{children}</AppFrame>
              </RealtimeProvider>
            </AuthProvider>
          </I18nProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
