import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/routing";
import { PageTop } from "@/components/PageTop";
import { alternates } from "@/lib/seo";

export async function generateMetadata({ params: { locale } }: { params: { locale: string } }): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: "About" });
  return { title: t("metaTitle"), description: t("p1"), alternates: alternates(locale, "/a-propos") };
}

export default async function AProposPage({ params: { locale } }: { params: { locale: string } }) {
  setRequestLocale(locale);
  const t = await getTranslations("About");

  return (
    <>
      <PageTop title={t("title")}>{t("p1")}</PageTop>
      <div className="mx-auto grid max-w-[1440px] items-center gap-12 px-5 pb-24 lg:grid-cols-[1fr_1.1fr] lg:gap-20 lg:px-12 lg:pb-36">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/miels/v1/rayon.webp" alt={t("imageAlt")} width={820} height={666} className="mx-auto h-auto w-full max-w-[620px]" />
        <div>
          <p className="max-w-[46ch] text-2xl font-medium leading-snug lg:text-3xl lg:leading-snug">{t("p2")}</p>
          <dl className="mt-10 grid gap-7 text-lg">
            {(["pure", "flower", "call"] as const).map((k) => (
              <div key={k}>
                <dt className="display text-3xl">{t(`${k}Title`)}</dt>
                <dd className="mt-1.5 max-w-[50ch] leading-relaxed">{t(`${k}Text`)}</dd>
              </div>
            ))}
          </dl>
          <Link href="/boutique" className="btn-ink mt-10">{t("cta")}</Link>
        </div>
      </div>
    </>
  );
}
