import type { Locale } from "@/i18n/routing";
import { HONEYS } from "./honeys";

type Text = Record<Locale, string>;

export interface BlogPost {
  slug: string;
  colour: string;
  image: { src: string; w: number; h: number };
  title: Text;
  excerpt: Text;
  sections: { title: Text; text: Text }[];
}

const V = "/miels/v1";

// Practical guides. No health promises: honey is a food.
export const blogPosts: BlogPost[] = [
  {
    slug: "pourquoi-le-miel-cristallise",
    colour: HONEYS.lavande.bg,
    image: { src: `${V}/cuillere.webp`, w: 700, h: 1253 },
    title: { fr: "Pourquoi le miel durcit, et quoi faire", ar: "لماذا يتجمد العسل وماذا تفعل" },
    excerpt: {
      fr: "Un miel qui cristallise n'est pas abîmé. Voici pourquoi il change, et comment le rendre liquide.",
      ar: "العسل الذي يتبلور ليس فاسدًا. إليك سبب تغيره وكيف تعيده سائلًا.",
    },
    sections: [
      {
        title: { fr: "C'est une affaire de sucres", ar: "الأمر يتعلق بالسكريات" },
        text: {
          fr: "Le miel contient surtout du fructose et du glucose. Le glucose se dépose peu à peu en petits cristaux. Plus la fleur en donne, plus le miel durcit vite. C'est naturel et cela ne change rien à sa qualité.",
          ar: "يحتوي العسل أساسًا على الفركتوز والغلوكوز. يترسب الغلوكوز شيئًا فشيئًا على شكل بلورات صغيرة، وكلما زادت نسبته في الزهرة تجمد العسل أسرع. هذا أمر طبيعي ولا يمس جودته.",
        },
      },
      {
        title: { fr: "Le rendre liquide", ar: "كيف تعيده سائلًا" },
        text: {
          fr: "Posez le pot fermé dans un bol d'eau tiède, à 40 °C au plus, et laissez faire. Évitez le micro-ondes et l'eau bouillante : trop de chaleur abîme les arômes.",
          ar: "ضع البرطمان مغلقًا في وعاء ماء دافئ لا تتجاوز حرارته 40 درجة واتركه يذوب. تجنب الميكروويف والماء المغلي، فالحرارة الزائدة تفسد النكهة.",
        },
      },
      {
        title: { fr: "Ou le garder comme ça", ar: "أو اتركه كما هو" },
        text: {
          fr: "Un miel cristallisé se tartine sans couler. Beaucoup de gens le préfèrent ainsi sur une tranche de pain.",
          ar: "العسل المتبلور يُدهن دون أن يسيل، وكثيرون يفضلونه هكذا على قطعة خبز.",
        },
      },
    ],
  },
  {
    slug: "comment-reconnaitre-un-vrai-miel",
    colour: HONEYS.jujubier.bg,
    image: { src: `${V}/rayon.webp`, w: 820, h: 666 },
    title: { fr: "Comment reconnaître un vrai miel ?", ar: "كيف تعرف العسل الحقيقي؟" },
    excerpt: {
      fr: "Le verre d'eau, l'allumette, la goutte sur le papier : ces tests ne prouvent rien. Ce qui aide vraiment.",
      ar: "كأس الماء وعود الكبريت والقطرة على الورق: هذه التجارب لا تثبت شيئًا. إليك ما يفيد حقًا.",
    },
    sections: [
      {
        title: { fr: "Les tests à la maison se trompent", ar: "تجارب المنزل تخطئ" },
        text: {
          fr: "Un sirop épais peut rester au fond d'un verre d'eau, et un vrai miel peut s'y mélanger vite s'il est jeune ou plus humide. Ces tests mesurent surtout l'épaisseur.",
          ar: "قد يبقى شراب سميك في قاع كأس الماء، وقد يذوب عسل حقيقي بسرعة إذا كان حديثًا أو أكثر رطوبة. هذه التجارب تقيس الكثافة فقط.",
        },
      },
      {
        title: { fr: "Seul un laboratoire peut trancher", ar: "المختبر وحده يحسم" },
        text: {
          fr: "L'analyse des sucres et des pollens dit si du sirop a été ajouté et de quelles fleurs vient le miel. Un vendeur sérieux accepte qu'on lui pose la question.",
          ar: "تحليل السكريات وحبوب اللقاح يبين إن أضيف شراب ومن أي أزهار جاء العسل. والبائع الجاد يقبل أن تسأله عن ذلك.",
        },
      },
      {
        title: { fr: "Ce que vous pouvez regarder", ar: "ما يمكنك ملاحظته" },
        text: {
          fr: "Demandez la fleur, la région et la récolte. Méfiez-vous d'un prix très bas pour un miel rare. Et ne vous inquiétez pas s'il cristallise : c'est bon signe plutôt qu'un défaut.",
          ar: "اسأل عن الزهرة والمنطقة وموسم الجني، واحذر من سعر منخفض جدًا لعسل نادر. ولا تقلق إذا تبلور، فهذا أقرب إلى علامة جيدة منه إلى عيب.",
        },
      },
    ],
  },
  {
    slug: "miel-et-apiculture-en-algerie",
    colour: HONEYS.eucalyptus.bg,
    image: { src: `${V}/eucalyptus-a.webp`, w: 360, h: 360 },
    title: { fr: "Les fleurs du miel algérien", ar: "أزهار العسل الجزائري" },
    excerpt: {
      fr: "Des orangers de la Mitidja aux jujubiers de la steppe : ce que les abeilles butinent, et quand.",
      ar: "من برتقال المتيجة إلى سدر السهوب: ما يرعاه النحل ومتى.",
    },
    sections: [
      {
        title: { fr: "Le printemps près de la mer", ar: "الربيع قرب البحر" },
        text: {
          fr: "Dans la plaine de la Mitidja, les orangers fleurissent au printemps et donnent un miel clair et parfumé. Les fleurs des champs suivent, avec un miel qui change d'une année à l'autre.",
          ar: "في سهل المتيجة يزهر البرتقال في الربيع ويعطي عسلًا فاتحًا وعطرًا. ثم تأتي أزهار الحقول بعسل يتغير من سنة إلى أخرى.",
        },
      },
      {
        title: { fr: "L'été, eucalyptus et jujubier", ar: "الصيف: الكاليتوس والسدر" },
        text: {
          fr: "L'eucalyptus, planté en grand nombre dans le nord, donne un miel ambré au goût boisé. Dans la steppe, le jujubier sauvage, le sedra, donne un miel épais et foncé, le plus recherché du pays.",
          ar: "الكاليتوس المغروس بكثرة في الشمال يعطي عسلًا كهرمانيًا بطعم خشبي. وفي السهوب تعطي السدرة البرية عسلًا سميكًا غامقًا هو الأكثر طلبًا في البلاد.",
        },
      },
      {
        title: { fr: "En altitude", ar: "في المرتفعات" },
        text: {
          fr: "Thym, chardons et herbes sauvages poussent sur les reliefs. Leur miel est sombre, dense, avec un goût qui reste.",
          ar: "ينمو الزعتر والشوك والأعشاب البرية في المرتفعات، وعسلها داكن وكثيف وطعمه يدوم.",
        },
      },
    ],
  },
];
