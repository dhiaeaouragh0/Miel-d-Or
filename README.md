# Miel d'Or — Storefront

Customer-facing storefront for the Miel d'Or honey store (https://miel.dhiae.space),
built with Next.js 14 (App Router) + TypeScript + Tailwind CSS + next-intl (fr/ar).

## Backend: the multi-tenant SaaS

Products, categories, delivery prices, orders and the store settings come from
`backend-saas` (https://saas.dhiae.space), store slug **`miel-dor`**
(`NEXT_PUBLIC_STORE_SLUG`). Everything is managed in the admin panel
https://webdz.dhiae.space:

- products / categories / stock → the "Nos Miels" menu and the shop filters
- Paramètres → Contact: phone, WhatsApp, public email, address, social links
  (an empty field hides it on the site; changes show within ~5 min)
- Paramètres → Livraison: free-shipping threshold (also shown in the top bar)
- Paramètres → Pixels: Facebook / TikTok pixels

Orders are sent as `items[]` (whole cart, or one product with "Commander
maintenant"), with the store slug and the ad-tracking ids (`lib/pixels.ts`).
The backend re-checks stock, prices, free shipping and anti-fraud.

## Deploy

```bash
./deploy.sh   # builds into .next-new, swaps, restarts pm2 "miel2-site" (port 4005), rolls back on failure
```

Do not run a plain `npm run build` while the site is live. Pages are cached
(ISR): home and product pages 60 s, contact/livraison 5 min; the shop is dynamic.

`.env` (not in git, see `.env.example`): API URL, store slug, and
`RESEND_API_KEY` / `CONTACT_EMAIL` for the contact form.

## Structure

```
app/
  page.tsx                  Home
  boutique/page.tsx         Shop: categories, search, sort, pagination (server side)
  produit/[slug]/page.tsx   Product detail (variant selector, gallery)
  commander/page.tsx        Checkout: whole cart or one product, cash-on-delivery
  panier/page.tsx           Client-side cart (localStorage)
  livraison/page.tsx        Delivery prices per wilaya + free-shipping rule
  a-propos/page.tsx         Brand story
  blog/, blog/[slug]/       Placeholder blog (static data in lib/blog-data.ts)
  contact/page.tsx          Contact info + placeholder form
components/                 Header, Footer, Hero, ProductCard, ProductOptions, Hex…
context/CartContext.tsx     Cart state (localStorage-backed)
lib/api.ts                  Typed fetch client for backend-saas (?store=miel-dor)
lib/types.ts                Shared TypeScript types — single source of truth
lib/contacts.ts             Store contacts from the SaaS (with fallback values)
lib/pixels.ts               Facebook / TikTok pixels (shared with Miska)
lib/utils.ts                Price formatting, Algerian phone regex
```

## Multi-language (French / Arabic)

The site now runs on `next-intl` with two locales: `fr` (default) and `ar`.

- URLs are locale-prefixed: `/fr/boutique`, `/ar/boutique`. Visiting `/` redirects
  to the default locale via `middleware.ts`.
- `messages/fr.json` and `messages/ar.json` hold every UI string — nav, hero,
  buttons, form labels/errors, footer, etc. Edit these directly to tweak copy.
- Arabic renders right-to-left automatically: `app/[locale]/layout.tsx` sets
  `dir="rtl"` on `<html>` when `locale === "ar"`, and a few spots use Tailwind's
  logical `start-*`/`end-*` utilities (instead of `left-*`/`right-*`) so badges,
  cart icon, and the header dropdown flip sides correctly — notably
  `components/Hero.tsx`, `components/ProductCard.tsx`, `components/Header.tsx`.
- A language switcher (`components/LocaleSwitcher.tsx`) sits in the header.
- Headings use a Cairo Arabic web font when `dir="rtl"` (see the `.font-serif`
  override in `app/globals.css`); body text uses Inter for French and falls
  back to Cairo for Arabic via the `font-arabic` class on `<body>`.
- Always import `Link`, `useRouter`, `usePathname`, `redirect` from
  `@/i18n/routing` (not `next/link` / `next/navigation`) anywhere you add new
  internal navigation — that's what keeps the `/fr` or `/ar` prefix attached.

**What's intentionally still French-only:** product names/descriptions (they
come from your API, which doesn't store Arabic fields yet) and the sample
blog posts / home-page testimonials (static placeholder content). If you want
those translated too, the backend needs an Arabic field per product (e.g.
`name_ar`, `description_ar`), and the storefront would pick the right one
based on the active locale.

## Notes on the checkout flow

- The backend's `POST /api/orders` accepts one product/variant per order, so
  the cart is a convenience wishlist: each line links to its own `/commander`
  checkout. This matches the brief's "default to single-item checkout" guidance.
- Phone validation follows the Algerian mobile pattern (`05/06/07XXXXXXXX`).
- Shipping fee is resolved live from the selected wilaya + delivery type
  (`domicile`/`agence`) and shown in the order summary before submission.

## What's still a placeholder

- The "compte" (account) icon in the header links to `/compte`, which doesn't
  exist yet — intentional, per the brief ("no auth for customers").
- Blog content is static sample copy — swap `lib/blog-data.ts` for a CMS later.
- The contact form doesn't submit anywhere yet — wire it to email/Resend/etc.
