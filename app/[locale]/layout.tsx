import type { Metadata } from "next";
import { Playfair_Display, Inter, Cairo } from "next/font/google";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import "../globals.css";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { AnnouncementBar } from "@/components/AnnouncementBar";
import { Pixels } from "@/components/Pixels";
import { StoreProvider, type StoreSettings } from "@/components/StoreProvider";
import { CartProvider } from "@/context/CartContext";
import { routing, localeDirection, type Locale } from "@/i18n/routing";
import { getCategories, getStoreInfo } from "@/lib/api";
import { getContacts } from "@/lib/contacts";
import { FREE_SHIPPING_THRESHOLD } from "@/lib/utils";

const playfair = Playfair_Display({ subsets: ["latin"], variable: "--font-playfair", display: "swap" });
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
// Arabic-friendly font, used only when locale === "ar"
const cairo = Cairo({ subsets: ["arabic", "latin"], variable: "--font-cairo", display: "swap", preload: false });

export const metadata: Metadata = {
  metadataBase: new URL("https://miel.dhiae.space"),
  title: {
    default: "Miel d'Or — Naturellement bon",
    template: "%s | Miel d'Or",
  },
  description:
    "Miel 100% naturel et artisanal, récolté avec soin en Algérie. Livraison rapide, paiement à la livraison.",
};

// Both locales are pre-rendered; pages are then served from cache (ISR).
export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

async function loadStoreSettings(): Promise<StoreSettings> {
  const [contacts, categories, info] = await Promise.all([
    getContacts(),
    getCategories().catch(() => []),
    getStoreInfo().catch(() => null),
  ]);
  return {
    contacts,
    categories: categories.map(({ _id, name, slug }) => ({ _id, name, slug })),
    freeShippingThreshold: info?.freeShippingThreshold ?? FREE_SHIPPING_THRESHOLD,
  };
}

export default async function LocaleLayout({
  children,
  params: { locale },
}: {
  children: React.ReactNode;
  params: { locale: string };
}) {
  if (!routing.locales.includes(locale as Locale)) notFound();
  setRequestLocale(locale);

  const [messages, store] = await Promise.all([getMessages(), loadStoreSettings()]);
  const dir = localeDirection[locale as Locale];
  const isArabic = locale === "ar";

  return (
    <html lang={locale} dir={dir}>
      <body
        className={`${playfair.variable} ${inter.variable} ${cairo.variable} ${
          isArabic ? "font-arabic" : "font-sans"
        } antialiased`}
      >
        <NextIntlClientProvider messages={messages}>
          <StoreProvider value={store}>
            <CartProvider>
              <Pixels />
              <AnnouncementBar />
              <Header />
              <main>{children}</main>
              <Footer />
            </CartProvider>
          </StoreProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
