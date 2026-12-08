import type { Metadata, Viewport } from "next";
import "./globals.css";
import "./fonts.css";
import { getLocale } from "@/lib/locale";

export const metadata: Metadata = {
  title: {
    default: "السلطان العقاري | AL SOLTAN",
    template: "%s | السلطان العقاري",
  },
  description:
    "عقارات للبيع والإيجار في النزهة الجديدة وشرق بركات، القاهرة. Real estate for sale and rent in New Nozha, Cairo.",
  icons: {
    icon: [
      { url: "/brand/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/brand/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: "/brand/apple-touch-icon.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#0b0b0c",
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale();
  return (
    <html lang={locale} dir={locale === "ar" ? "rtl" : "ltr"}>
      <body>{children}</body>
    </html>
  );
}
