"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/routing";
import { getProductById, getWilayas, createOrder, ApiError } from "@/lib/api";
import type { ShippingWilaya, DeliveryType, Order } from "@/lib/types";
import { algerianPhoneRegex, formatPrice, normalizePhone, getDisplayImages, variantLabel } from "@/lib/utils";
import { getTrackingData, trackInitiateCheckout, trackPurchase } from "@/lib/pixels";
import { applyQuote, priceCart, priceToday, type Quote } from "@/lib/pricing";
import { useCart, useFreshCart, type CartLine } from "@/context/CartContext";
import { LineImage, Stepper, useLineName } from "@/components/LineParts";
import { CartChanged, LineOffer, LineTotal } from "@/components/Offers";
import { PageTop } from "@/components/PageTop";
import { Price } from "@/components/Price";
import { useStore } from "@/components/StoreProvider";
import { tagValue } from "@/lib/honeys";

/** Label, field and error message, linked together for screen readers. */
function Field({
  id,
  label,
  error,
  className = "",
  children,
}: {
  id: string;
  label: ReactNode;
  error?: string;
  className?: string;
  children: (props: { id: string; className: string; "aria-invalid": boolean; "aria-describedby"?: string }) => ReactNode;
}) {
  return (
    <div className={className}>
      <label htmlFor={id} className="font-semibold">{label}</label>
      {children({ id, className: "field", "aria-invalid": Boolean(error), "aria-describedby": error ? `${id}-error` : undefined })}
      {error && <p id={`${id}-error`} className="field-error">{error}</p>}
    </div>
  );
}

export default function CommanderPage() {
  const t = useTranslations("Checkout");
  const searchParams = useSearchParams();
  const { lines: cartLines, hydrated, changed, clear, refresh, takeQuote, updateQuantity } = useCart();
  useFreshCart();
  const { freeShippingThreshold } = useStore();
  const label = useLineName();

  // "Commander maintenant" on a product page: a one-product order that does
  // not touch the cart. Otherwise the whole cart is ordered.
  const directProductId = searchParams.get("productId") ?? "";
  const directSku = searchParams.get("variantSku") ?? "";
  const directQty = Math.max(1, Number(searchParams.get("quantity")) || 1);
  const isDirect = Boolean(directProductId && directSku);

  const schema = useMemo(
    () =>
      z
        .object({
          customerName: z.string().trim().min(2, t("errors.name")),
          customerPhone: z.string().transform(normalizePhone).pipe(z.string().regex(algerianPhoneRegex, t("errors.phone"))),
          customerEmail: z.string().trim().email(t("errors.email")).optional().or(z.literal("")),
          wilaya: z.string().min(1, t("errors.wilaya")),
          deliveryType: z.enum(["domicile", "agence"]),
          commune: z.string().optional(),
          address: z.string().optional(),
          note: z.string().optional(),
        })
        // The address is only needed for home delivery: with "agence" the
        // customer collects the parcel at the delivery office.
        .superRefine((v, ctx) => {
          if (v.deliveryType !== "domicile") return;
          if (!v.commune?.trim()) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["commune"], message: t("errors.commune") });
          if ((v.address?.trim().length ?? 0) < 3)
            ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["address"], message: t("errors.address") });
        }),
    [t]
  );
  type FormValues = z.infer<typeof schema>;

  const [directLine, setDirectLine] = useState<CartLine | null>(null);
  const [directState, setDirectState] = useState<"loading" | "ok" | "notFound" | "error">(isDirect ? "loading" : "ok");
  const [wilayas, setWilayas] = useState<ShippingWilaya[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  // The total given by the SaaS after a price change, for this exact order.
  const [answer, setAnswer] = useState<{ key: string; quote: Quote } | null>(null);
  const [order, setOrder] = useState<Order | null>(null);
  const [orderedLines, setOrderedLines] = useState<CartLine[]>([]);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { deliveryType: "domicile" },
  });

  useEffect(() => {
    getWilayas()
      .then(setWilayas)
      .catch(() => setWilayas([]));
  }, []);

  useEffect(() => {
    if (!isDirect) return;
    setDirectState("loading");
    getProductById(directProductId)
      .then((product) => {
        const variant = product.variants.find((v) => v.sku === directSku);
        if (!variant || variant.stock <= 0) {
          setDirectState("notFound");
          return;
        }
        setDirectLine({
          productId: product._id,
          slug: product.slug,
          name: product.name,
          nameAr: tagValue(product, "nom-ar"),
          image: getDisplayImages(product, variant)[0],
          variantSku: variant.sku,
          variantLabel: variantLabel(product, variant),
          ...priceToday(variant),
          quantity: Math.min(directQty, variant.stock),
          stock: variant.stock,
        });
        setDirectState("ok");
      })
      .catch((err) => setDirectState(err instanceof ApiError && err.status === 404 ? "notFound" : "error"));
  }, [isDirect, directProductId, directSku, directQty]);

  const lines = isDirect ? priceCart(directLine ? [directLine] : []) : cartLines;

  const wilayaName = watch("wilaya");
  const deliveryType = watch("deliveryType") as DeliveryType;
  const selectedWilaya = wilayas.find((w) => w.nom === wilayaName);
  const orderKey = JSON.stringify([lines.map((l) => [l.productId, l.variantSku, l.quantity]), wilayaName, deliveryType]);
  const quote = answer?.key === orderKey ? answer.quote : null;
  const subtotal = quote ? quote.subtotal : lines.reduce((s, l) => s + l.lineTotal, 0);
  const isFree = quote ? quote.shippingFee === 0 : freeShippingThreshold > 0 && subtotal >= freeShippingThreshold;
  const shippingFee = quote?.shippingFee ?? (selectedWilaya
    ? isFree
      ? 0
      : deliveryType === "agence"
        ? selectedWilaya.prixAgence
        : selectedWilaya.prixDomicile
    : 0);
  const total = subtotal + shippingFee;

  // Pixels: checkout started, once the lines are known
  const linesKey = lines.map((l) => `${l.variantSku}x${l.quantity}`).join(",");
  useEffect(() => {
    if (lines.length > 0 && !order) {
      trackInitiateCheckout(lines.map((l) => ({ id: l.productId, name: l.name, price: l.unitPrice, quantity: l.quantity })));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [linesKey]);

  function setQuantity(line: CartLine, q: number) {
    if (isDirect) setDirectLine((l) => (l ? { ...l, quantity: Math.max(1, Math.min(q, l.stock)) } : l));
    else updateQuantity(line, q);
  }

  async function onSubmit(values: FormValues) {
    if (lines.length === 0) return;
    if (lines.some((l) => l.soldOut)) {
      setSubmitError(t("removeSoldOut"));
      return;
    }
    setSubmitting(true);
    setSubmitError(null);
    const commune = values.commune?.trim() ?? "";
    try {
      const result = await createOrder({
        items: lines.map((l) => ({ productId: l.productId, variantSku: l.variantSku, quantity: l.quantity })),
        customerName: values.customerName.trim(),
        customerPhone: values.customerPhone,
        customerEmail: values.customerEmail || undefined,
        wilaya: values.wilaya,
        deliveryType: values.deliveryType,
        address: values.deliveryType === "domicile" ? `${commune}, ${values.address?.trim()}` : commune,
        note: values.note?.trim() || undefined,
        tracking: getTrackingData(),
        expectedTotal: total,
      });
      trackPurchase(
        result._id,
        result.totalPrice ?? total,
        lines.map((l) => ({ id: l.productId, name: l.name, price: l.unitPrice, quantity: l.quantity }))
      );
      setOrderedLines(lines); // the API does not send product names back
      setOrder(result);
      if (!isDirect) clear();
      window.scrollTo({ top: 0 });
    } catch (err) {
      if (err instanceof ApiError && err.code === "PRICE_CHANGED" && err.quote) {
        const latest = err.quote;
        if (isDirect) setDirectLine((l) => l && applyQuote([l], latest).items[0]);
        else takeQuote(latest);
        setAnswer({ key: orderKey, quote: latest });
        // Kept in one piece and left to right inside the Arabic sentence.
        setSubmitError(t("priceChanged", { total: `\u2066${formatPrice(latest.total ?? 0).replace(/\s/g, "\u00a0")}\u2069` }));
      } else if (err instanceof ApiError && err.status === 409) {
        // The cart then says which honey is missing.
        setSubmitError(!isDirect && (await refresh(true)) ? null : t("outOfStock"));
      } else if (err instanceof ApiError && err.status >= 400 && err.status < 500 && err.message) {
        // Server messages (invalid phone, product removed, too many orders…) are meant for the customer.
        setSubmitError(err.message);
      } else {
        setSubmitError(t("genericError"));
      }
    } finally {
      setSubmitting(false);
    }
  }

  if (order) {
    return (
      <>
        <PageTop title={t("confirmedTitle")}>
          <p>{t.rich("confirmedDesc", { phone: () => <bdi dir="ltr" className="font-semibold">{order.customerPhone}</bdi> })}</p>
          {order.customerEmail && <p>{t("confirmedEmail", { email: order.customerEmail })}</p>}
        </PageTop>
        <div className="mx-auto max-w-[640px] px-5 pb-28 text-lg">
          <dl className="flex justify-between gap-4 border-b-2 border-ink py-4">
            <dt>{t("orderNumber")}</dt>
            <dd className="font-semibold"><bdi dir="ltr">{order._id.slice(-8).toUpperCase()}</bdi></dd>
          </dl>
          <ul className="border-b-2 border-ink py-4">
            {orderedLines.map((l) => (
              <li key={`${l.productId}:${l.variantSku}`} className="py-1">
                {label.name(l)}
                {l.variantLabel && ` (${label.size(l)})`} × {l.quantity}
              </li>
            ))}
          </ul>
          <dl className="flex items-end justify-between gap-4 py-4">
            <dt>{t("total")}</dt>
            <dd><Price value={order.totalPrice} className="display text-4xl" /></dd>
          </dl>
          <Link href="/" className="btn-ink mt-6">{t("backHome")}</Link>
        </div>
      </>
    );
  }

  if ((isDirect && directState === "loading") || (!isDirect && !hydrated)) {
    return <PageTop title={t("title")} small fill><p>{t("loading")}</p></PageTop>;
  }

  if ((isDirect && directState !== "ok") || lines.length === 0) {
    const message = !isDirect ? t("emptyCart") : directState === "notFound" ? t("productNotFound") : t("productLoadError");
    return (
      <PageTop title={message} fill>
        <Link href="/boutique" className="btn-ink mt-3">{t("continueShopping")}</Link>
      </PageTop>
    );
  }

  return (
    <>
      <PageTop title={t("title")} small />
      <div className="mx-auto grid max-w-[1440px] items-start gap-12 px-5 pb-24 lg:grid-cols-[1.4fr_1fr] lg:gap-24 lg:px-12 lg:pb-36">
        <form onSubmit={handleSubmit(onSubmit)} className="grid gap-6 sm:grid-cols-2" noValidate>
          <Field id="nom" label={t("fullName")} error={errors.customerName?.message} className="sm:col-span-2">
            {(f) => <input {...f} {...register("customerName")} autoComplete="name" placeholder={t("fullNamePlaceholder")} />}
          </Field>
          <Field id="tel" label={t("phone")} error={errors.customerPhone?.message}>
            {(f) => (
              <input {...f} {...register("customerPhone")} type="tel" inputMode="tel" autoComplete="tel" dir="ltr" className="field rtl:text-end" placeholder="0551234567" />
            )}
          </Field>
          <Field id="email" label={t("email")} error={errors.customerEmail?.message}>
            {(f) => (
              <input {...f} {...register("customerEmail")} type="email" autoComplete="email" dir="ltr" className="field rtl:text-end" placeholder="vous@exemple.com" />
            )}
          </Field>
          <Field id="wilaya" label={t("wilaya")} error={errors.wilaya?.message}>
            {(f) => (
              <select {...f} {...register("wilaya")}>
                <option value="">{t("chooseWilaya")}</option>
                {wilayas.map((w) => (
                  <option key={w._id} value={w.nom}>
                    {String(w.numero).padStart(2, "0")} {w.nom}
                  </option>
                ))}
              </select>
            )}
          </Field>
          <Field
            id="commune"
            label={<>{t("commune")} {deliveryType === "agence" && <span className="font-normal">({t("optional")})</span>}</>}
            error={errors.commune?.message}
          >
            {(f) => <input {...f} {...register("commune")} placeholder={t("communePlaceholder")} />}
          </Field>

          <fieldset className="sm:col-span-2">
            <legend className="font-semibold">{t("delivery")}</legend>
            <div className="mt-2 grid gap-3 sm:grid-cols-2">
              {(["domicile", "agence"] as const).map((type) => {
                const price = selectedWilaya ? (type === "agence" ? selectedWilaya.prixAgence : selectedWilaya.prixDomicile) : null;
                return (
                  <label
                    key={type}
                    className="flex min-h-[60px] cursor-pointer items-center justify-between gap-3 rounded-2xl px-4 py-3 shadow-[inset_0_0_0_1.5px_rgb(43_21_5/0.45)] has-[:checked]:bg-honey has-[:checked]:shadow-[inset_0_0_0_3px_#2B1505] has-[:focus-visible]:outline has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-offset-2"
                  >
                    <span className="flex items-center gap-3 font-medium">
                      <input type="radio" value={type} {...register("deliveryType")} className="h-5 w-5 accent-ink" />
                      {type === "agence" ? t("deliveryAgency") : t("deliveryHome")}
                    </span>
                    {price !== null && (isFree ? <span className="font-semibold">{t("free")}</span> : <Price value={price} className="font-semibold" />)}
                  </label>
                );
              })}
            </div>
            {deliveryType === "agence" && <p className="mt-3 text-ink-soft">{t("agenceHint")}</p>}
          </fieldset>

          {deliveryType !== "agence" && (
            <Field id="adresse" label={t("address")} error={errors.address?.message} className="sm:col-span-2">
              {(f) => <textarea {...f} {...register("address")} rows={2} autoComplete="street-address" placeholder={t("addressPlaceholder")} />}
            </Field>
          )}
          <Field id="note" label={t("note")} className="sm:col-span-2">
            {(f) => <textarea {...f} {...register("note")} rows={2} placeholder={t("notePlaceholder")} />}
          </Field>

          <div className="sm:col-span-2">
            {!submitError && !isDirect && changed && <CartChanged className="mb-4" />}
            {submitError && <p role="alert" className="mb-4 rounded-2xl bg-[#FCE4E0] px-4 py-3 font-medium text-[#8A100B]">{submitError}</p>}
            <button type="submit" disabled={submitting} className="btn-ink w-full text-lg">
              {submitting ? t("sending") : t("confirm")}
            </button>
            <p className="mt-3 text-center text-ink-soft">{t("cod")}</p>
          </div>
        </form>

        <aside className="order-first rounded-tile bg-honey p-6 sm:p-8 lg:sticky lg:top-24 lg:order-none">
          <h2 className="text-xl font-semibold">{t("summary")}</h2>
          <ul className="mt-5 grid gap-4">
            {lines.map((line) => (
              <li key={`${line.productId}:${line.variantSku}`} className="flex items-center gap-4">
                <LineImage line={line} size={68} />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold leading-tight">{label.name(line)}</p>
                  <p>
                    {label.size(line)}
                    {!isDirect && ` × ${line.quantity}`}
                  </p>
                  {isDirect && <div className="mt-2"><Stepper value={line.quantity} max={line.stock} onChange={(n) => setQuantity(line, n)} /></div>}
                  <LineOffer line={line} onQuantity={(n) => setQuantity(line, n)} />
                </div>
                <LineTotal line={line} className="font-semibold" />
              </li>
            ))}
          </ul>
          {!isDirect && <Link href="/panier" className="link mt-4 inline-block">{t("editCart")}</Link>}
          <dl className="mt-5 grid gap-2 border-t-2 border-ink pt-5">
            <div className="flex justify-between"><dt>{t("subtotal")}</dt><dd><Price value={subtotal} /></dd></div>
            <div className="flex justify-between gap-4">
              <dt>{t("shipping")}</dt>
              <dd className="text-end">{selectedWilaya ? (shippingFee === 0 ? t("free") : <Price value={shippingFee} />) : t("chooseWilayaFirst")}</dd>
            </div>
            <div className="mt-2 flex items-end justify-between">
              <dt className="text-lg font-semibold">{t("total")}</dt>
              <dd aria-live="polite"><Price value={total} className="display text-5xl" /></dd>
            </div>
          </dl>
          {!isFree && freeShippingThreshold > 0 && (
            <p className="mt-4 leading-snug">
              {t.rich("freeShippingHint", {
                threshold: () => <Price value={freeShippingThreshold} className="font-semibold" />,
                remaining: () => <Price value={freeShippingThreshold - subtotal} className="font-semibold" />,
              })}
            </p>
          )}
        </aside>
      </div>
    </>
  );
}
