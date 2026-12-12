// Store contacts (phone, WhatsApp, email, address, social links) come from
// the SaaS store record, edited in webdz (Paramètres → Contact). An empty
// field there hides it on the site. If the SaaS cannot be reached (e.g.
// during a build), the last known values below are used instead.
import { getStoreInfo } from "./api";
import type { StoreInfo } from "./types";

const BRAND = "Miel d'Or";

export type SocialKey = "instagram" | "tiktok" | "facebook";

export interface SocialLink {
  key: SocialKey;
  label: string;
  url: string;
  handle: string;
}

export interface Contacts {
  phone?: { display: string; href: string };
  whatsapp?: { display: string; href: string };
  email?: string;
  address?: string;
  socials: SocialLink[];
}

const FALLBACK: Partial<StoreInfo> = {
  phone: "0555233492",
  publicEmail: "dhiaeaouragh0@gmail.com",
  address: "Kouba, Alger, Algérie",
};

// "+213 555..." / "00213555..." -> "0555..."
function localDigits(phone: string): string {
  const p = phone.replace(/[\s.\-()]/g, "");
  if (p.startsWith("+213")) return "0" + p.slice(4);
  if (p.startsWith("00213")) return "0" + p.slice(5);
  return p;
}

function phoneInfo(raw?: string) {
  if (!raw?.trim()) return undefined;
  const local = localDigits(raw);
  const valid = /^0\d{9}$/.test(local);
  return {
    display: valid ? local.replace(/^(\d{4})(\d{2})(\d{2})(\d{2})$/, "$1 $2 $3 $4") : raw.trim(),
    intl: valid ? `213${local.slice(1)}` : local.replace(/\D/g, ""),
  };
}

function socialHandle(key: SocialKey, url: string): string {
  try {
    const first = new URL(url).pathname.split("/").filter(Boolean)[0] || "";
    if (key === "tiktok") return first ? (first.startsWith("@") ? first : `@${first}`) : "TikTok";
    if (key === "instagram") return first ? `@${first}` : "Instagram";
    return first && first !== "profile.php" ? first : BRAND;
  } catch {
    return key === "facebook" ? BRAND : key;
  }
}

const LABELS: Record<SocialKey, string> = { instagram: "Instagram", tiktok: "TikTok", facebook: "Facebook" };

export function contactsFromStore(store: Partial<StoreInfo>): Contacts {
  const phone = phoneInfo(store.phone);
  const whatsapp = phoneInfo(store.whatsapp);
  const socials = (["instagram", "tiktok", "facebook"] as const)
    .map((key) => {
      const raw = store.socialLinks?.[key]?.trim();
      if (!raw) return null;
      const url = /^https?:\/\//.test(raw) ? raw : `https://${raw}`;
      return { key, label: LABELS[key], url, handle: socialHandle(key, url) };
    })
    .filter((s): s is SocialLink => s !== null);

  return {
    phone: phone ? { display: phone.display, href: `tel:+${phone.intl}` } : undefined,
    whatsapp: whatsapp ? { display: whatsapp.display, href: `https://wa.me/${whatsapp.intl}` } : undefined,
    email: store.publicEmail?.trim() || undefined,
    address: store.address?.trim() || undefined,
    socials,
  };
}

/** Server side: the store's contacts, cached with the store info (5 min). */
export async function getContacts(): Promise<Contacts> {
  try {
    return contactsFromStore(await getStoreInfo());
  } catch {
    return contactsFromStore(FALLBACK);
  }
}
