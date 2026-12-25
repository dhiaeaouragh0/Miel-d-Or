"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/i18n/routing";
import { SocialIcon } from "./SocialIcon";
import { useStore } from "./StoreProvider";

export function Footer() {
  const t = useTranslations("Footer");
  const { contacts } = useStore();
  const link = "inline-block py-1.5 text-lg hover:underline underline-offset-4 decoration-2";

  return (
    <footer className="overflow-hidden bg-ink text-milk">
      <div className="mx-auto grid max-w-[1440px] gap-10 px-5 pt-16 sm:grid-cols-3 lg:px-12 lg:pt-24">
        <div>
          <h2 className="font-semibold text-honey">{t("shopTitle")}</h2>
          <ul className="mt-2">
            <li><Link href="/boutique" className={link}>{t("shop")}</Link></li>
            <li><Link href="/panier" className={link}>{t("myCart")}</Link></li>
            <li><Link href="/livraison" className={link}>{t("delivery")}</Link></li>
          </ul>
        </div>
        <div>
          <h2 className="font-semibold text-honey">{t("aboutTitle")}</h2>
          <ul className="mt-2">
            <li><Link href="/a-propos" className={link}>{t("about")}</Link></li>
            <li><Link href="/blog" className={link}>{t("blog")}</Link></li>
          </ul>
        </div>
        <div>
          <h2 className="font-semibold text-honey">{t("contactTitle")}</h2>
          <ul className="mt-2">
            {contacts.phone && (
              <li><a href={contacts.phone.href} className={link}><bdi dir="ltr">{contacts.phone.display}</bdi></a></li>
            )}
            {contacts.whatsapp && (
              <li><a href={contacts.whatsapp.href} target="_blank" rel="noopener noreferrer" className={link}>WhatsApp</a></li>
            )}
            {contacts.email && (
              <li><a href={`mailto:${contacts.email}`} className={`${link} break-all`}>{contacts.email}</a></li>
            )}
            <li><Link href="/contact" className={link}>{t("write")}</Link></li>
          </ul>
          {contacts.socials.length > 0 && (
            <div className="mt-4 flex gap-3">
              {contacts.socials.map((s) => (
                <a key={s.key} href={s.url} target="_blank" rel="noopener noreferrer" aria-label={s.label} className="grid h-12 w-12 place-items-center rounded-full bg-milk text-ink hover:bg-honey">
                  <SocialIcon name={s.key} className="h-5 w-5" />
                </a>
              ))}
            </div>
          )}
        </div>
      </div>
      <p className="mt-16 text-center font-display text-[24.5vw] leading-[.72] text-honey lg:mt-20" lang="fr" dir="ltr" aria-hidden="true">
        Miel d&apos;Or
      </p>
      <p className="relative bg-ink px-5 py-5 text-center text-base">© {new Date().getFullYear()} Miel d&apos;Or</p>
    </footer>
  );
}
