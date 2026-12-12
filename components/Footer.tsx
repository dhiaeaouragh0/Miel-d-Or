"use client";

import { useTranslations } from "next-intl";
import { Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { Link } from "@/i18n/routing";
import { HexBadge, BeeIcon } from "./Hex";
import { SocialIcon } from "./SocialIcon";
import { useStore } from "./StoreProvider";

export function Footer() {
  const t = useTranslations("Footer");
  const { contacts } = useStore();

  return (
    <footer className="bg-espresso text-cream/90 mt-24">
      <div className="max-w-7xl mx-auto px-4 py-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
        <div>
          <div className="flex items-center gap-3 mb-4">
            <HexBadge size={40} filled>
              <BeeIcon className="w-5 h-5" />
            </HexBadge>
            <span className="font-serif text-lg text-cream">MIEL D&apos;OR</span>
          </div>
          <p className="text-sm text-cream/70">{t("tagline")}</p>
          {contacts.socials.length > 0 && (
            <div className="flex gap-3 mt-5">
              {contacts.socials.map((s) => (
                <a
                  key={s.key}
                  href={s.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={s.label}
                  className="w-9 h-9 rounded-full border border-cream/20 flex items-center justify-center hover:text-gold-light hover:border-gold-light transition-colors"
                >
                  <SocialIcon name={s.key} className="w-4 h-4" />
                </a>
              ))}
            </div>
          )}
        </div>

        <div>
          <h3 className="font-serif text-cream mb-4">{t("navTitle")}</h3>
          <ul className="space-y-2 text-sm text-cream/70">
            <li><Link href="/boutique" className="hover:text-gold-light">{t("shop")}</Link></li>
            <li><Link href="/a-propos" className="hover:text-gold-light">{t("about")}</Link></li>
            <li><Link href="/blog" className="hover:text-gold-light">{t("blog")}</Link></li>
            <li><Link href="/contact" className="hover:text-gold-light">{t("contact")}</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="font-serif text-cream mb-4">{t("serviceTitle")}</h3>
          <ul className="space-y-2 text-sm text-cream/70">
            <li><Link href="/panier" className="hover:text-gold-light">{t("myCart")}</Link></li>
            <li><Link href="/livraison" className="hover:text-gold-light">{t("delivery")}</Link></li>
            <li>{t("cod")}</li>
            <li>{t("deliveryAllWilayas")}</li>
          </ul>
        </div>

        <div>
          <h3 className="font-serif text-cream mb-4">{t("contactTitle")}</h3>
          <ul className="space-y-3 text-sm text-cream/70">
            {contacts.phone && (
              <li>
                <a href={contacts.phone.href} className="flex items-center gap-2 hover:text-gold-light" dir="ltr">
                  <Phone className="w-4 h-4 shrink-0" /> {contacts.phone.display}
                </a>
              </li>
            )}
            {contacts.whatsapp && (
              <li>
                <a href={contacts.whatsapp.href} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 hover:text-gold-light">
                  <MessageCircle className="w-4 h-4 shrink-0" /> WhatsApp
                </a>
              </li>
            )}
            {contacts.email && (
              <li>
                <a href={`mailto:${contacts.email}`} className="flex items-center gap-2 hover:text-gold-light break-all">
                  <Mail className="w-4 h-4 shrink-0" /> {contacts.email}
                </a>
              </li>
            )}
            {contacts.address && (
              <li className="flex items-center gap-2">
                <MapPin className="w-4 h-4 shrink-0" /> {contacts.address}
              </li>
            )}
          </ul>
        </div>
      </div>
      <div className="border-t border-cream/10 py-5 text-center text-xs text-cream/50">
        © {new Date().getFullYear()} {t("copyright")}
      </div>
    </footer>
  );
}
