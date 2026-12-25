// The honeys of the shop, written into the SaaS (store "miel-dor").
//
//   node scripts/catalogue.mjs             shows what would be added
//   node scripts/catalogue.mjs --apply     adds what is missing (never changes an existing product)
//   node scripts/catalogue.mjs --pause     every product becomes "Épuisé" (stock 0), stocks are saved
//   node scripts/catalogue.mjs --reprendre puts the saved stocks back
//
// Prices, stocks, texts and photos are then edited in webdz. Keep the tag
// "miel:…" on a product: it gives the page its colour.
import { createRequire } from "node:module";
import fs from "node:fs";

const BACKEND = "/home/dhiae/websites/backend-saas";
const BACKUPS = "/home/dhiae/saas-backups";
const SAVED = `${BACKUPS}/miel-stock-en-pause.json`;
const SITE = "https://miel.dhiae.space";
const require = createRequire(`${BACKEND}/package.json`);
require("dotenv").config({ path: `${BACKEND}/.env`, quiet: true });
const mongoose = require("mongoose");
const { default: slugify } = await import(`${BACKEND}/src/utils/slugify.js`);

const STOCK = 20;
const CATEGORIES = [
  { key: "arbres", name: "Miels d'arbres", ar: "عسل الأشجار" },
  { key: "fleurs", name: "Miels de fleurs", ar: "عسل الأزهار" },
  { key: "montagne", name: "Miels de montagne", ar: "عسل الجبال" },
  { key: "coffrets", name: "Rayons et coffrets", ar: "الشهد والعلب" },
];
const jars = (a, b, c) => ({ "250 g": a, "500 g": b, "1 kg": c });
const PRODUCTS = [
  {
    key: "jujubier", cat: "arbres", name: "Miel de jujubier", ar: "عسل السدر", prices: jars(1500, 2800, 5200),
    fr: "Le miel du jujubier sauvage, la sedra de la steppe. Ambre foncé, épais, avec un goût de caramel et de datte qui reste longtemps en bouche. Goûtez-le d'abord seul, à la cuillère.",
    arText: "عسل السدرة البرية التي تنمو في السهوب. كهرماني غامق وسميك، بطعم الكراميل والتمر الذي يدوم طويلًا. تذوقه أولًا وحده بالملعقة.",
  },
  {
    key: "oranger", cat: "arbres", name: "Miel d'oranger", ar: "عسل البرتقال", prices: jars(900, 1600, 3000),
    fr: "Un miel clair et doux qui sent la fleur d'oranger. Il coule facilement et se mélange bien au thé, au yaourt et aux gâteaux.",
    arText: "عسل فاتح وحلو تفوح منه رائحة زهر البرتقال. يسيل بسهولة ويمتزج جيدًا مع الشاي والياغورت والحلويات.",
  },
  {
    key: "lavande", cat: "fleurs", name: "Miel de lavande", ar: "عسل الخزامى", prices: jars(1000, 1800, 3400),
    fr: "Un miel très pâle et très fin. Il commence floral, finit doux, et devient crémeux en cristallisant : il se tartine alors sans couler.",
    arText: "عسل فاتح جدًا وناعم. يبدأ بنكهة زهرية وينتهي حلوًا، ويصبح كريميًا عند التبلور فيُدهن على الخبز دون أن يسيل.",
  },
  {
    key: "eucalyptus", cat: "arbres", name: "Miel d'eucalyptus", ar: "عسل الكاليتوس", prices: jars(900, 1600, 3000),
    fr: "Un miel ambré et boisé, avec une petite fraîcheur de menthol. Il cristallise en grains fins et fond vite dans une infusion ou un lait chaud.",
    arText: "عسل كهرماني بنكهة خشبية مع لمسة منعشة من النعناع. يتبلور بحبيبات ناعمة ويذوب بسرعة في الأعشاب المنقوعة أو الحليب الساخن.",
  },
  {
    key: "montagne", cat: "montagne", name: "Miel de montagne", ar: "عسل الجبل", prices: jars(1200, 2200, 4000),
    fr: "Un miel sombre et dense, butiné sur le thym et les herbes sauvages des hauteurs. Il a du caractère : essayez-le avec une viande grillée ou un fromage fort.",
    arText: "عسل داكن وكثيف جناه النحل من الزعتر والأعشاب البرية في المرتفعات. طعمه قوي: جربه مع اللحم المشوي أو الجبن القوي.",
  },
  {
    key: "fleurs", cat: "fleurs", name: "Miel toutes fleurs", ar: "عسل الأزهار", prices: jars(800, 1400, 2600),
    fr: "Le miel de tous les jours. Les abeilles passent d'une fleur des champs à l'autre, alors sa couleur et son goût changent un peu à chaque récolte. Rond, souple, facile à aimer.",
    arText: "عسل كل يوم. ينتقل النحل بين أزهار الحقول، لذلك يتغير لونه وطعمه قليلًا مع كل موسم. متوازن ولين ويحبه الجميع.",
  },
  {
    key: "coffret", cat: "coffrets", name: "Coffret trois miels", ar: "علبة ثلاثة أنواع", prices: { "3 x 250 g": 3200 },
    fr: "Trois pots de 250 g pour comparer ou pour offrir : lavande, oranger et jujubier. Du plus clair au plus foncé, trois goûts qui ne se ressemblent pas.",
    arText: "ثلاثة برطمانات من 250 غ للمقارنة أو للإهداء: الخزامى والبرتقال والسدر. من الأفتح إلى الأغمق، ثلاث نكهات لا تتشابه.",
  },
  {
    key: "rayon", cat: "coffrets", name: "Rayon de miel", ar: "شهد العسل", prices: { "300 g": 1500 },
    fr: "Le miel tel que les abeilles le rangent, dans sa cire. On coupe un morceau, on le croque, le miel coule et on laisse la cire.",
    arText: "العسل كما يخزنه النحل داخل شمعه. اقطع قطعة وامضغها فيسيل العسل، ثم اترك الشمع.",
  },
];

const has = (f) => process.argv.includes(f);
await mongoose.connect(process.env.MONGO_URI);
const db = mongoose.connection.db;
const store = await db.collection("stores").findOne({ slug: "miel-dor" });
if (!store) throw new Error("store miel-dor not found");
const cats = db.collection("categories");
const products = db.collection("products");

if (has("--pause") || has("--reprendre")) {
  const list = await products.find({ store: store._id }).toArray();
  if (has("--pause")) {
    if (fs.existsSync(SAVED)) throw new Error(`already paused (${SAVED} exists)`);
    fs.writeFileSync(SAVED, JSON.stringify(Object.fromEntries(list.map((p) => [p._id, Object.fromEntries(p.variants.map((v) => [v.sku, v.stock]))]))));
    await products.updateMany({ store: store._id }, { $set: { "variants.$[].stock": 0, updatedAt: new Date() } });
    console.log(`${list.length} products are now "Épuisé". Stocks saved in ${SAVED}`);
  } else {
    const saved = JSON.parse(fs.readFileSync(SAVED, "utf8"));
    for (const p of list) {
      const variants = p.variants.map((v) => ({ ...v, stock: saved[p._id]?.[v.sku] ?? v.stock }));
      await products.updateOne({ _id: p._id }, { $set: { variants, updatedAt: new Date() } });
    }
    fs.renameSync(SAVED, SAVED.replace(".json", `-${Date.now()}.json`));
    console.log(`${list.length} products are back on sale.`);
  }
} else {
  const apply = has("--apply");
  if (apply) {
    const file = `${BACKUPS}/miel-before-catalogue-${new Date().toISOString().replace(/[:.]/g, "").slice(0, 15)}.json`;
    const before = { products: await products.find({ store: store._id }).toArray(), categories: await cats.find({ store: store._id }).toArray() };
    fs.writeFileSync(file, JSON.stringify(before, null, 1));
    console.log("backup:", file);
  }
  const ids = {};
  for (const [i, c] of CATEGORIES.entries()) {
    const slug = slugify(c.name);
    const found = await cats.findOne({ store: store._id, slug });
    ids[c.key] = found?._id;
    if (found) continue;
    console.log(`+ category ${c.name} (${slug})`);
    if (!apply) continue;
    const now = new Date();
    const r = await cats.insertOne({ store: store._id, name: c.name, slug, description: "", image: "", parent: null, sortOrder: i + 1, isActive: true, createdAt: now, updatedAt: now, __v: 0 });
    ids[c.key] = r.insertedId;
  }
  const start = Date.now();
  for (const [i, p] of PRODUCTS.entries()) {
    if (await products.findOne({ store: store._id, tags: `miel:${p.key}` })) {
      console.log(`= ${p.name}: already there, not changed`);
      continue;
    }
    const sizes = Object.keys(p.prices);
    const main = sizes.includes("500 g") ? "500 g" : sizes[0];
    const image = `${SITE}/miels/v1/carte-${p.key}.webp`;
    const when = new Date(start - i * 60_000); // "newest first" then shows them in this order
    const doc = {
      store: store._id, name: p.name, slug: slugify(p.name), description: `${p.fr}\n\n[AR]\n${p.arText}`, brand: "",
      category: ids[p.cat], images: [image], tags: [`miel:${p.key}`, `nom-ar:${p.ar}`],
      optionTypes: [{ name: "poids", displayName: "Poids", values: sizes, swatches: {} }],
      variants: sizes.map((s) => ({
        sku: `${p.key}-${s}`.toUpperCase().replace(/\s+/g, ""), price: p.prices[s], stock: STOCK, images: [], attributes: { poids: s }, isDefault: s === main,
      })),
      basePrice: p.prices[main], isFeatured: p.cat !== "coffrets", createdAt: when, updatedAt: when, __v: 0,
    };
    console.log(`+ ${p.name} (${doc.slug}) ${sizes.map((s) => `${s}: ${p.prices[s]} DA`).join(", ")}`);
    if (apply) await products.insertOne(doc);
  }
  if (!apply) console.log("\nNothing was written. Add --apply to write.");
}
await mongoose.disconnect();
