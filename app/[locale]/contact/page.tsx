import { getTranslations, setRequestLocale } from "next-intl/server";
import type { Metadata } from "next";
import { Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { HexBadge } from "@/components/Hex";
import { ContactForm } from "@/components/ContactForm";
import { SocialIcon } from "@/components/SocialIcon";
import { getContacts } from "@/lib/contacts";

export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Contact");
  return { title: t("title") };
}

function Row({ icon, label, children }: { icon: React.ReactNode; label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-4">
      <HexBadge size={48}>{icon}</HexBadge>
      <div className="min-w-0">
        <div className="text-sm text-espresso/50">{label}</div>
        <div className="font-medium text-espresso break-words">{children}</div>
      </div>
    </div>
  );
}

export default async function ContactPage({ params: { locale } }: { params: { locale: string } }) {
  setRequestLocale(locale);
  const t = await getTranslations("Contact");
  const contacts = await getContacts();

  return (
    <section className="max-w-5xl mx-auto px-4 py-14 grid lg:grid-cols-2 gap-12">
      <div>
        <div className="eyebrow">{t("eyebrow")}</div>
        <h1 className="font-serif text-3xl sm:text-4xl text-espresso mt-2 mb-6">{t("title")}</h1>
        <p className="text-espresso/70 mb-8">{t("subtitle")}</p>
        <div className="space-y-5">
          {contacts.phone && (
            <Row icon={<Phone className="w-5 h-5" />} label={t("phone")}>
              <a href={contacts.phone.href} dir="ltr" className="hover:text-gold-dark">{contacts.phone.display}</a>
            </Row>
          )}
          {contacts.whatsapp && (
            <Row icon={<MessageCircle className="w-5 h-5" />} label="WhatsApp">
              <a href={contacts.whatsapp.href} target="_blank" rel="noopener noreferrer" dir="ltr" className="hover:text-gold-dark">
                {contacts.whatsapp.display}
              </a>
            </Row>
          )}
          {contacts.email && (
            <Row icon={<Mail className="w-5 h-5" />} label={t("email")}>
              <a href={`mailto:${contacts.email}`} className="hover:text-gold-dark">{contacts.email}</a>
            </Row>
          )}
          {contacts.address && (
            <Row icon={<MapPin className="w-5 h-5" />} label={t("address")}>
              {contacts.address}
            </Row>
          )}
        </div>
        {contacts.socials.length > 0 && (
          <div className="flex flex-wrap gap-3 mt-8">
            {contacts.socials.map((s) => (
              <a
                key={s.key}
                href={s.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 border border-gold/30 rounded-full px-4 py-2 text-sm text-espresso hover:border-gold hover:text-gold-dark"
              >
                <SocialIcon name={s.key} className="w-4 h-4" /> {s.handle}
              </a>
            ))}
          </div>
        )}
      </div>

      <ContactForm />
    </section>
  );
}
