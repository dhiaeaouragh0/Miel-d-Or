import { getTranslations, setRequestLocale } from "next-intl/server";
import type { Metadata } from "next";
import { ContactForm } from "@/components/ContactForm";
import { PageTop } from "@/components/PageTop";
import { SocialIcon } from "@/components/SocialIcon";
import { getContacts } from "@/lib/contacts";
import { alternates } from "@/lib/seo";

export const revalidate = 300;

export async function generateMetadata({ params: { locale } }: { params: { locale: string } }): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: "Contact" });
  return { title: t("metaTitle"), description: t("subtitle"), alternates: alternates(locale, "/contact") };
}

export default async function ContactPage({ params: { locale } }: { params: { locale: string } }) {
  setRequestLocale(locale);
  const t = await getTranslations("Contact");
  const contacts = await getContacts();

  return (
    <>
      <PageTop title={t("title")}>{t("subtitle")}</PageTop>
      <div className="mx-auto grid max-w-[1440px] gap-14 px-5 pb-24 pt-6 lg:grid-cols-[1.1fr_1fr] lg:gap-20 lg:px-12 lg:pb-36">
        <div>
          {contacts.phone && (
            <a href={contacts.phone.href} className="display block text-[2.6rem] hover:underline sm:text-6xl lg:text-7xl">
              <bdi dir="ltr">{contacts.phone.display}</bdi>
            </a>
          )}
          <div className="mt-7 grid gap-4 text-xl">
            {contacts.whatsapp && (
              <a href={contacts.whatsapp.href} target="_blank" rel="noopener noreferrer" className="link justify-self-start">
                WhatsApp <bdi dir="ltr">{contacts.whatsapp.display}</bdi>
              </a>
            )}
            {contacts.email && <a href={`mailto:${contacts.email}`} className="link justify-self-start break-all">{contacts.email}</a>}
            {contacts.address && <address className="not-italic">{contacts.address}</address>}
          </div>
          {contacts.socials.length > 0 && (
            <div className="mt-8 flex flex-wrap gap-3">
              {contacts.socials.map((s) => (
                <a key={s.key} href={s.url} target="_blank" rel="noopener noreferrer" className="btn-line">
                  <SocialIcon name={s.key} className="h-5 w-5" /> <bdi>{s.handle}</bdi>
                </a>
              ))}
            </div>
          )}
        </div>
        <div>
          <h2 className="mb-6 text-2xl font-semibold">{t("formTitle")}</h2>
          <ContactForm />
        </div>
      </div>
    </>
  );
}
