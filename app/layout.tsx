import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import Script from "next/script";
import { Providers } from "@/components/providers";
import "./globals.css";

// Self-hosted Geist (OFL, from the `geist` package): no network needed at build time or offline.
const geistSans = localFont({ src: "../node_modules/geist/dist/fonts/geist-sans/Geist-Variable.woff2", variable: "--font-sans", weight: "100 900" });
const literata = localFont({ src: [{ path: "../node_modules/@fontsource-variable/literata/files/literata-latin-wght-normal.woff2", style: "normal" }, { path: "../node_modules/@fontsource-variable/literata/files/literata-latin-wght-italic.woff2", style: "italic" }], variable: "--font-reading", weight: "200 900" });
const geistMono = localFont({ src: "../node_modules/geist/dist/fonts/geist-mono/GeistMono-Variable.woff2", variable: "--font-geist-mono", weight: "100 900" });

export const metadata: Metadata = {
  title: { default: "DryRun", template: "%s · DryRun" },
  description: "SEBI Grade A (IT stream) Phase 2 preparation: learn, practise, master.",
  applicationName: "DryRun",
  appleWebApp: { capable: true, title: "DryRun", statusBarStyle: "black-translucent" },
  icons: { icon: "/icons/icon-192.png", apple: "/icons/apple-touch-icon.png" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#121927",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

// Dark by default; a stored "light" preference is applied before first paint.
const themeScript = `try{if(localStorage.getItem('dryrun_theme')==='light'){document.documentElement.classList.remove('dark')}}catch(e){}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`dark ${geistSans.variable} ${geistMono.variable} ${literata.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        <Script id="theme-init" strategy="beforeInteractive" dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-full flex flex-col">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
