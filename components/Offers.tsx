"use client";

import { useTranslations } from "next-intl";
import { nearOffer, type CartItem, type Offer, type Priced } from "@/lib/pricing";
import { Price } from "./Price";

/** "2 pour 4 500 DA" */
function Lot({ offer }: { offer: Offer }) {
  return useTranslations("Offers").rich("lot", { count: offer.quantity, price: () => <Price value={offer.price} /> });
}

/** Buttons of the product page: they set the quantity. */
export function OfferPicker({ offers, quantity, stock, dark, onPick }: { offers: Offer[]; quantity: number; stock: number; dark?: boolean; onPick: (n: number) => void }) {
  const t = useTranslations("Offers");
  const list = offers.filter((o) => o.quantity <= stock);
  if (!list.length) return null;
  return (
    <fieldset className="mt-7">
      <legend className="mb-2.5 font-semibold">{t("title")}{list.some((o) => o.mix) && ` (${t("mix")})`}</legend>
      <div className="flex flex-wrap gap-2.5">
        {list.map((o) => {
          const on = quantity === o.quantity;
          return (
            <button
              key={o.quantity}
              type="button"
              aria-pressed={on}
              onClick={() => onPick(on ? 1 : o.quantity)}
              className={`min-h-[52px] rounded-full px-6 text-lg font-semibold transition-colors ${on ? (dark ? "bg-honey text-ink" : "bg-ink text-milk") : "shadow-[inset_0_0_0_2px_currentColor] hover:bg-ink/10"}`}
            >
              <Lot offer={o} />
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

/** Under a line of the cart: the offer it has, or the one it is close to. */
export function LineOffer({ line, onQuantity }: { line: Priced<CartItem>; onQuantity?: (n: number) => void }) {
  const t = useTranslations("Offers");
  if (line.soldOut) return <p className="font-semibold text-[#8A100B]">{t("soldOut")}</p>;
  if (line.discount > 0) return <p className="font-medium">{t.rich("saved", { price: () => <Price value={line.discount} /> })}</p>;
  const near = onQuantity && nearOffer(line);
  if (!near) return null;
  return (
    <button type="button" onClick={() => onQuantity(near.quantity)} className="link min-h-[44px] text-start">
      {t.rich("addOne", { lot: () => <Lot offer={near} /> })}
    </button>
  );
}

/** Total of a line, with the price without the offer when there is one. */
export function LineTotal({ line, className = "" }: { line: Priced<CartItem>; className?: string }) {
  if (line.soldOut) return <span className={className}>—</span>;
  const normal = Math.max(line.lineTotal + line.discount, (line.compareAtPrice ?? 0) * line.quantity);
  return (
    <span className={`shrink-0 text-end leading-tight ${className}`}>
      <Price value={line.lineTotal} />
      {normal > line.lineTotal && <s className="block text-base font-normal"><Price value={normal} /></s>}
    </span>
  );
}

/** Said when a price went up or a honey sold out since it was added. */
export function CartChanged({ className = "" }: { className?: string }) {
  const t = useTranslations("Offers");
  return <p role="status" className={`rounded-2xl bg-white px-4 py-3 font-medium ${className}`}>{t("changed")}</p>;
}
