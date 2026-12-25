import type { Locale } from "@/i18n/routing";
import type { Product } from "./types";

// The look of each honey: its screen colour, its big word, its pictures and its
// tasting notes. A product is linked to one of them by the tag "miel:<key>"
// (webdz keeps the tags when a product is edited there). A product without that
// tag still works everywhere: it gets the default colour and its own photos.

export type HoneyKey =
  | "lavande" | "oranger" | "fleurs" | "eucalyptus" | "jujubier" | "montagne" | "rayon" | "coffret";

type Text = Record<Locale, string>;

export interface Honey {
  key: HoneyKey;
  /** Colour that fills the screen. Dark text (ink) is readable on all of them, except when dark = true. */
  bg: string;
  dark?: boolean;
  word: Text;
  /** Width of the word in em, in Lalezar: lets CSS size it without measuring. */
  wordWidth: Record<Locale, number>;
  /** Cut-out picture, width and height in px of the large file. */
  image: { src: string; small: string; medium?: string; w: number; h: number };
  plants: boolean;
  notes?: { colour: Text; taste: Text; texture: Text; pairing: Text };
}

const V = "/miels/v1";
const jar = (key: string) => ({ src: `${V}/pot-${key}.webp`, small: `${V}/pot-${key}-s.webp`, medium: `${V}/pot-${key}-m.webp`, w: 640, h: 896 });

/** From the palest honey to the darkest. */
export const HONEYS: Record<HoneyKey, Honey> = {
  lavande: {
    key: "lavande", bg: "#AB97DB", plants: true, image: jar("lavande"),
    word: { fr: "Lavande", ar: "الخزامى" }, wordWidth: { fr: 3.53, ar: 2.84 },
    notes: {
      colour: { fr: "Doré très pâle", ar: "ذهبي فاتح جدًا" },
      taste: { fr: "Floral et fin", ar: "زهري وناعم" },
      texture: { fr: "Lisse, devient crémeux en cristallisant", ar: "أملس، ويصبح كريميًا عند التبلور" },
      pairing: { fr: "Fromage frais, fruits, yaourt", ar: "الجبن الطازج والفواكه والياغورت" },
    },
  },
  oranger: {
    key: "oranger", bg: "#F58A4B", plants: true, image: jar("oranger"),
    word: { fr: "Oranger", ar: "البرتقال" }, wordWidth: { fr: 3.43, ar: 2.68 },
    notes: {
      colour: { fr: "Doré clair", ar: "ذهبي فاتح" },
      taste: { fr: "Doux, parfum de fleur d'oranger", ar: "حلو برائحة زهر البرتقال" },
      texture: { fr: "Fluide, coule vite", ar: "سائل ويسيل بسرعة" },
      pairing: { fr: "Baghrir, thé, salade d'oranges", ar: "البغرير والشاي وسلطة البرتقال" },
    },
  },
  fleurs: {
    key: "fleurs", bg: "#F0859A", plants: true, image: jar("fleurs"),
    word: { fr: "Fleurs", ar: "الأزهار" }, wordWidth: { fr: 2.57, ar: 2.08 },
    notes: {
      colour: { fr: "Doré", ar: "ذهبي" },
      taste: { fr: "Rond, change un peu à chaque récolte", ar: "متوازن ويتغير قليلًا مع كل موسم" },
      texture: { fr: "Souple, facile à étaler", ar: "لين وسهل الدهن" },
      pairing: { fr: "Msemen, crêpes, café au lait", ar: "المسمن والكريب والقهوة بالحليب" },
    },
  },
  eucalyptus: {
    key: "eucalyptus", bg: "#86B597", plants: true, image: jar("eucalyptus"),
    word: { fr: "Eucalyptus", ar: "الكاليتوس" }, wordWidth: { fr: 4.62, ar: 3.8 },
    notes: {
      colour: { fr: "Ambre", ar: "كهرماني" },
      taste: { fr: "Boisé, une pointe de menthol", ar: "خشبي مع لمسة من النعناع" },
      texture: { fr: "Dense, cristallise en grains fins", ar: "كثيف ويتبلور بحبيبات ناعمة" },
      pairing: { fr: "Infusions, lait chaud, pain complet", ar: "الأعشاب المنقوعة والحليب الساخن والخبز الكامل" },
    },
  },
  jujubier: {
    key: "jujubier", bg: "#F9BE3B", plants: true, image: jar("jujubier"),
    word: { fr: "Jujubier", ar: "السدر" }, wordWidth: { fr: 3.37, ar: 2.05 },
    notes: {
      colour: { fr: "Ambre foncé", ar: "كهرماني غامق" },
      taste: { fr: "Caramel et datte, reste longtemps en bouche", ar: "كراميل وتمر، يبقى طعمه طويلًا" },
      texture: { fr: "Épais, coule lentement", ar: "سميك ويسيل ببطء" },
      pairing: { fr: "À la cuillère, kesra chaude, beurre", ar: "بالملعقة أو مع الكسرة الساخنة والزبدة" },
    },
  },
  montagne: {
    key: "montagne", bg: "#6FAFC9", plants: true, image: jar("montagne"),
    word: { fr: "Montagne", ar: "الجبل" }, wordWidth: { fr: 4.32, ar: 2.05 },
    notes: {
      colour: { fr: "Brun rouge", ar: "بني محمر" },
      taste: { fr: "Corsé, thym et herbes sauvages", ar: "قوي، زعتر وأعشاب برية" },
      texture: { fr: "Très dense", ar: "كثيف جدًا" },
      pairing: { fr: "Viande grillée, marinades, fromage fort", ar: "اللحم المشوي والتتبيلات والجبن القوي" },
    },
  },
  rayon: {
    key: "rayon", bg: "#3A1C08", dark: true, plants: false,
    image: { src: `${V}/rayon.webp`, small: `${V}/rayon-s.webp`, w: 820, h: 666 },
    word: { fr: "Rayon", ar: "الشهد" }, wordWidth: { fr: 2.66, ar: 2.17 },
    notes: {
      colour: { fr: "Doré, dans sa cire", ar: "ذهبي داخل شمعه" },
      taste: { fr: "Fleurs et cire chaude", ar: "أزهار وشمع دافئ" },
      texture: { fr: "Il croque, puis il fond", ar: "يُقضم ثم يذوب" },
      pairing: { fr: "Pain chaud, fromage frais", ar: "الخبز الساخن والجبن الطازج" },
    },
  },
  coffret: {
    key: "coffret", bg: "#FFDF94", plants: false,
    image: { src: `${V}/coffret.webp`, small: `${V}/coffret-s.webp`, w: 1100, h: 440 },
    word: { fr: "Coffret", ar: "العلبة" }, wordWidth: { fr: 2.96, ar: 2.01 },
  },
};

/** The six honeys, palest first: hero, colour scale. */
export const SCALE: HoneyKey[] = ["lavande", "oranger", "fleurs", "eucalyptus", "jujubier", "montagne"];

/** All the sizes of the picture, for srcset. */
export const imageSet = ({ image: i }: Honey) =>
  [`${i.small} ${i.medium ? 360 : 460}w`, i.medium && `${i.medium} 480w`, `${i.src} ${i.w}w`].filter(Boolean).join(", ");

export const DEFAULT_BG = "#F9BE3B";

export function tagValue(product: Pick<Product, "tags">, name: string): string | undefined {
  const tag = product.tags?.find((t) => t.startsWith(`${name}:`));
  return tag?.slice(name.length + 1).trim() || undefined;
}

export function honeyOf(product: Pick<Product, "tags">): Honey | undefined {
  const key = tagValue(product, "miel");
  return key && key in HONEYS ? HONEYS[key as HoneyKey] : undefined;
}

/** Name in the visitor's language: the Arabic one is kept in the tag "nom-ar:…". */
export function productName(product: Pick<Product, "name" | "tags">, locale: string): string {
  return (locale === "ar" && tagValue(product, "nom-ar")) || product.name;
}

/** Descriptions are written "French text", then a line "[AR]", then the Arabic text. */
export function localText(text: string | undefined, locale: string): string {
  if (!text) return "";
  const [fr, ar] = text.split(/\n*\[AR\]\n*/);
  return (locale === "ar" && ar?.trim()) || fr.trim();
}

/** Category names come from webdz in French; known ones are translated here. */
const CATEGORIES_AR: Record<string, string> = {
  "miels-de-fleurs": "عسل الأزهار",
  "miels-darbres": "عسل الأشجار",
  "miels-de-montagne": "عسل الجبال",
  "rayons-et-coffrets": "الشهد والعلب",
};
export function categoryName(category: { name: string; slug: string }, locale: string): string {
  return (locale === "ar" && CATEGORIES_AR[category.slug]) || category.name;
}

/** "250 g" stays readable in both languages. */
export function sizeLabel(value: string, locale: string): string {
  const text = value.replace(/(\d+)\s*x\s*/i, "$1 × ");
  if (locale !== "ar") return text;
  return text.replace(/\s*kg$/i, " كلغ").replace(/\s*g$/i, " غ");
}
