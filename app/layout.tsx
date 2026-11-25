import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { getProducts } from "@/lib/data";

const inter = Inter({
  subsets: ["latin", "cyrillic"],
  variable: "--font-inter",
  display: "swap",
});

const themeInit = `
(function () {
  try {
    var saved = localStorage.getItem("theme");
    var theme = saved || (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    if (theme === "dark") document.documentElement.classList.add("dark");
  } catch (e) {}
})();
`;

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://vinat.ru"),
  title: {
    default: "VINAT — полимеры: полистирол, ПВД, полипропилен",
    template: "%s — VINAT",
  },
  description:
    "VINAT — поставки полистирола, полиэтилена низкого давления (ПВД) и полипропилена. Актуальные цены, паспорта качества марок, партнёры — Роснефть и Сибур.",
  keywords: [
    "полистирол",
    "ПВД",
    "полиэтилен низкого давления",
    "полипропилен",
    "полимеры",
    "VINAT",
  ],
  openGraph: {
    type: "website",
    locale: "ru_RU",
    siteName: "VINAT",
    title: "VINAT — полимеры: полистирол, ПВД, полипропилен",
    description:
      "Поставки полистирола, ПВД и полипропилена. Цены, марки, паспорта качества.",
  },
  icons: { icon: [{ url: "/logo/vinat-app-icon-dark.svg", type: "image/svg+xml" }] },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const products = await getProducts();
  const navProducts = products.map((p) => ({ slug: p.slug, name: p.name, visible: p.visible }));
  return (
    <html lang="ru" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInit }} />
      </head>
      <body className={`${inter.variable} flex min-h-screen flex-col antialiased`}>
        <Header products={navProducts} />
        <main className="flex-1">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
