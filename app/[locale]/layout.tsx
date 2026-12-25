import type { Metadata, Viewport } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import "../globals.css";
import { Bee } from "@/components/Bee";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Pixels } from "@/components/Pixels";
import { StoreProvider, type StoreSettings } from "@/components/StoreProvider";
import { CartProvider } from "@/context/CartContext";
import { routing, localeDirection, type Locale } from "@/i18n/routing";
import { getCategories, getStoreInfo } from "@/lib/api";
import { getContacts } from "@/lib/contacts";
import { SITE_URL } from "@/lib/seo";
import { FREE_SHIPPING_THRESHOLD } from "@/lib/utils";

export const viewport: Viewport = { themeColor: "#F9BE3B" };

export async function generateMetadata({ params: { locale } }: { params: { locale: string } }): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: "Meta" });
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: t("homeTitle"), template: "%s | Miel d'Or" },
    description: t("homeDescription"),
    openGraph: {
      type: "website",
      siteName: "Miel d'Or",
      locale: locale === "ar" ? "ar_DZ" : "fr_DZ",
      images: [{ url: "/miels/v1/partage.jpg", width: 1200, height: 630, alt: t("shareAlt") }],
    },
    twitter: { card: "summary_large_image" },
  };
}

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

  const [messages, store, t] = await Promise.all([getMessages(), loadStoreSettings(), getTranslations("Nav")]);
  const fonts = locale === "ar" ? ["lalezar-arabic", "readex-pro-arabic", "lalezar-latin"] : ["lalezar-latin", "readex-pro-latin"];

  return (
    <html lang={locale} dir={localeDirection[locale as Locale]}>
      <head>
        {fonts.map((f) => (
          <link key={f} rel="preload" as="font" type="font/woff2" href={`/fonts/${f}.woff2`} crossOrigin="anonymous" />
        ))}
      </head>
      <body>
        <a href="#contenu" className="fixed start-4 top-3 z-[70] -translate-y-24 rounded-full bg-ink px-5 py-3 font-semibold text-milk focus:translate-y-0">
          {t("skip")}
        </a>
        <NextIntlClientProvider messages={messages}>
          <StoreProvider value={store}>
            <CartProvider>
              <Pixels />
              <Header />
              <main id="contenu">{children}</main>
              <Footer />
              <Bee />
            </CartProvider>
          </StoreProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
