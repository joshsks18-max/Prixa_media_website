import type { Metadata, Viewport } from "next";
import { Inter, Manrope } from "next/font/google";
import "./globals.css";
import { brand } from "@/config/brand";
import { themeScript } from "@/components/theme/theme-script";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const manrope = Manrope({ subsets: ["latin"], variable: "--font-manrope", display: "swap", weight: ["500", "600", "700", "800"] });

export const metadata: Metadata = {
  metadataBase: new URL(brand.siteUrl),
  title: {
    default: `${brand.name} | Business Growth Agency in Chennai`,
    template: `%s | ${brand.name}`,
  },
  description:
    "Prixa Media is a Chennai-based business growth agency for businesses across Tamil Nadu: personal branding, digital marketing, web development and business automation.",
  applicationName: brand.name,
  formatDetection: { telephone: false },
  openGraph: { type: "website", siteName: brand.name, locale: "en_IN", url: "./" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#080d19" },
  ],
  width: "device-width",
  initialScale: 1,
  // Android Chrome: the on-screen keyboard shrinks the page instead of covering the chat box and form fields.
  interactiveWidget: "resizes-content",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en-IN" data-theme="light" suppressHydrationWarning className={`${inter.variable} ${manrope.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
