import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { cookies } from "next/headers";
import { THEME_COOKIE, THEME_INFO, parseTheme, themeClasses } from "@/lib/theme";
import { Providers } from "@/components/providers";
import "./globals.css";

// Self-hosted fonts (OFL, from npm packages): no network needed at build time or offline.
const geistSans = localFont({ src: "../node_modules/geist/dist/fonts/geist-sans/Geist-Variable.woff2", variable: "--font-geist-sans", weight: "100 900" });
const geistMono = localFont({ src: "../node_modules/geist/dist/fonts/geist-mono/GeistMono-Variable.woff2", variable: "--font-geist-mono", weight: "100 900" });
// Paper themes only. Not preloaded: a browser downloads a face only when the active theme uses it.
const kalam = localFont({
  src: [
    { path: "../node_modules/@fontsource/kalam/files/kalam-latin-400-normal.woff2", weight: "400" },
    { path: "../node_modules/@fontsource/kalam/files/kalam-latin-700-normal.woff2", weight: "700" },
  ],
  variable: "--font-kalam", preload: false,
});
const architects = localFont({ src: "../node_modules/@fontsource/architects-daughter/files/architects-daughter-latin-400-normal.woff2", variable: "--font-architects", weight: "400", preload: false });
const specialElite = localFont({ src: "../node_modules/@fontsource/special-elite/files/special-elite-latin-400-normal.woff2", variable: "--font-special-elite", weight: "400", preload: false });
const courierPrime = localFont({
  src: [
    { path: "../node_modules/@fontsource/courier-prime/files/courier-prime-latin-400-normal.woff2", weight: "400" },
    { path: "../node_modules/@fontsource/courier-prime/files/courier-prime-latin-700-normal.woff2", weight: "700" },
  ],
  variable: "--font-courier-prime", preload: false,
});
const caveat = localFont({
  src: [
    { path: "../node_modules/@fontsource/caveat/files/caveat-latin-400-normal.woff2", weight: "400" },
    { path: "../node_modules/@fontsource/caveat/files/caveat-latin-700-normal.woff2", weight: "700" },
  ],
  variable: "--font-caveat", preload: false,
});
const patrickHand = localFont({ src: "../node_modules/@fontsource/patrick-hand/files/patrick-hand-latin-400-normal.woff2", variable: "--font-patrick-hand", weight: "400", preload: false });
const vt323 = localFont({ src: "../node_modules/@fontsource/vt323/files/vt323-latin-400-normal.woff2", variable: "--font-vt323", weight: "400", preload: false });
const bangers = localFont({ src: "../node_modules/@fontsource/bangers/files/bangers-latin-400-normal.woff2", variable: "--font-bangers", weight: "400", preload: false });
const comicNeue = localFont({
  src: [
    { path: "../node_modules/@fontsource/comic-neue/files/comic-neue-latin-400-normal.woff2", weight: "400" },
    { path: "../node_modules/@fontsource/comic-neue/files/comic-neue-latin-700-normal.woff2", weight: "700" },
  ],
  variable: "--font-comic-neue", preload: false,
});
const imFell = localFont({
  src: [
    { path: "../node_modules/@fontsource/im-fell-english/files/im-fell-english-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "../node_modules/@fontsource/im-fell-english/files/im-fell-english-latin-400-italic.woff2", weight: "400", style: "italic" },
  ],
  variable: "--font-im-fell", preload: false,
});
const garamond = localFont({
  src: [
    { path: "../node_modules/@fontsource/eb-garamond/files/eb-garamond-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "../node_modules/@fontsource/eb-garamond/files/eb-garamond-latin-700-normal.woff2", weight: "700", style: "normal" },
    { path: "../node_modules/@fontsource/eb-garamond/files/eb-garamond-latin-400-italic.woff2", weight: "400", style: "italic" },
  ],
  variable: "--font-garamond", preload: false,
});
const spaceGrotesk = localFont({
  src: [
    { path: "../node_modules/@fontsource/space-grotesk/files/space-grotesk-latin-400-normal.woff2", weight: "400" },
    { path: "../node_modules/@fontsource/space-grotesk/files/space-grotesk-latin-700-normal.woff2", weight: "700" },
  ],
  variable: "--font-space-grotesk", preload: false,
});
const FONT_VARS = [geistSans, geistMono, kalam, architects, specialElite, courierPrime, caveat, patrickHand, vt323, bangers, comicNeue, imFell, garamond, spaceGrotesk]
  .map((f) => f.variable).join(" ");

export const metadata: Metadata = {
  title: { default: "DryRun", template: "%s · DryRun" },
  description: "SEBI Grade A (IT stream) Phase 2 preparation: learn, practise, master.",
  applicationName: "DryRun",
  appleWebApp: { capable: true, title: "DryRun", statusBarStyle: "black-translucent" },
  icons: { icon: "/icons/icon-192.png", apple: "/icons/apple-touch-icon.png" },
  formatDetection: { telephone: false },
};

// The browser bar follows the theme (the layout already reads cookies, so this renders per request anyway).
export async function generateViewport(): Promise<Viewport> {
  const theme = parseTheme((await cookies()).get(THEME_COOKIE)?.value);
  return { themeColor: THEME_INFO[theme].color, width: "device-width", initialScale: 1, viewportFit: "cover" };
}

// Dark by default; a stored theme is applied before first paint.

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const theme = parseTheme((await cookies()).get(THEME_COOKIE)?.value);
  return (
    <html lang="en" className={`${themeClasses(theme).join(" ")} ${FONT_VARS} h-full antialiased`} suppressHydrationWarning>
      <body className="min-h-full flex flex-col">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
