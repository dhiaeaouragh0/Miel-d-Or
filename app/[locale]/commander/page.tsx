"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useTranslations } from "next-intl";
import { CheckCircle2, Loader2 } from "lucide-react";
import { Link } from "@/i18n/routing";
import { getProductById, getWilayas, createOrder, ApiError } from "@/lib/api";
import type { ShippingWilaya, DeliveryType, Order } from "@/lib/types";
import { formatPrice, algerianPhoneRegex, normalizePhone, getDisplayImages, variantLabel } from "@/lib/utils";
import { getTrackingData, trackInitiateCheckout, trackPurchase } from "@/lib/pixels";
import { useCart, type CartLine } from "@/context/CartContext";
import { useStore } from "@/components/StoreProvider";
import { BeeIcon } from "@/components/Hex";

const input = "mt-1 w-full rounded-md border border-gold/30 px-3 py-2 focus-ring bg-white";

export default function CommanderPage() {
  const t = useTranslations("Checkout");
  const searchParams = useSearchParams();
  const { lines: cartLines, hydrated, clear } = useCart();
  const { freeShippingThreshold } = useStore();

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
          image: getDisplayImages(product, variant)[0],
          variantSku: variant.sku,
          variantLabel: variantLabel(product, variant),
          unitPrice: variant.price,
          quantity: Math.min(directQty, variant.stock),
          stock: variant.stock,
        });
        setDirectState("ok");
      })
      .catch((err) => setDirectState(err instanceof ApiError && err.status === 404 ? "notFound" : "error"));
  }, [isDirect, directProductId, directSku, directQty]);

  const lines: CartLine[] = isDirect ? (directLine ? [directLine] : []) : cartLines;

  const wilayaName = watch("wilaya");
  const deliveryType = watch("deliveryType") as DeliveryType;
  const selectedWilaya = wilayas.find((w) => w.nom === wilayaName);
  const subtotal = lines.reduce((s, l) => s + l.unitPrice * l.quantity, 0);
  const isFree = freeShippingThreshold > 0 && subtotal >= freeShippingThreshold;
  const shippingFee = selectedWilaya
    ? isFree
      ? 0
      : deliveryType === "agence"
        ? selectedWilaya.prixAgence
        : selectedWilaya.prixDomicile
    : 0;
  const total = subtotal + shippingFee;

  // Pixels: checkout started, once the lines are known
  const linesKey = lines.map((l) => `${l.variantSku}x${l.quantity}`).join(",");
  useEffect(() => {
    if (lines.length > 0 && !order) {
      trackInitiateCheckout(lines.map((l) => ({ id: l.productId, name: l.name, price: l.unitPrice, quantity: l.quantity })));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [linesKey]);

  function setDirectQuantity(q: number) {
    setDirectLine((l) => (l ? { ...l, quantity: Math.max(1, Math.min(q, l.stock)) } : l));
  }

  async function onSubmit(values: FormValues) {
    if (lines.length === 0) return;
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
      if (err instanceof ApiError && err.status === 409) {
        setSubmitError(err.message || t("outOfStock"));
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
      <div className="max-w-xl mx-auto px-4 py-24 text-center">
        <CheckCircle2 className="w-14 h-14 text-gold mx-auto mb-6" />
        <h1 className="font-serif text-3xl text-espresso mb-3">{t("confirmedTitle")}</h1>
        <p className="text-espresso/70">{t("confirmedDesc", { phone: order.customerPhone })}</p>
        {order.customerEmail && (
          <p className="text-espresso/60 text-sm mt-1">{t("confirmedEmail", { email: order.customerEmail })}</p>
        )}
        <div className="bg-white border border-gold/20 rounded-xl p-6 text-start text-sm space-y-2 mt-8">
          <div className="flex justify-between gap-4">
            <span>{t("orderNumber")}</span>
            <span className="font-medium break-all">{order._id.slice(-8).toUpperCase()}</span>
          </div>
          <ul className="border-t border-gold/10 pt-2 space-y-1 text-espresso/70">
            {orderedLines.map((l) => (
              <li key={`${l.productId}:${l.variantSku}`}>
                {l.name}
                {l.variantLabel && ` (${l.variantLabel})`} × {l.quantity}
              </li>
            ))}
          </ul>
          <div className="flex justify-between border-t border-gold/10 pt-2">
            <span>{t("total")}</span>
            <span className="font-medium">{formatPrice(order.totalPrice)}</span>
          </div>
        </div>
        <Link href="/" className="btn-primary inline-block mt-8">
          {t("backHome")}
        </Link>
      </div>
    );
  }

  if (isDirect && directState === "loading") {
    return <div className="max-w-3xl mx-auto px-4 py-24 text-center text-espresso/60">{t("loading")}</div>;
  }

  if (isDirect && directState !== "ok") {
    return (
      <div className="max-w-3xl mx-auto px-4 py-24 text-center">
        <p className="text-espresso/70 mb-6">{directState === "notFound" ? t("productNotFound") : t("productLoadError")}</p>
        <Link href="/boutique" className="btn-primary inline-block">{t("continueShopping")}</Link>
      </div>
    );
  }

  if (!isDirect && !hydrated) {
    return <div className="max-w-3xl mx-auto px-4 py-24 text-center text-espresso/60">{t("loading")}</div>;
  }

  if (lines.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-24 text-center">
        <BeeIcon className="w-10 h-10 text-gold/40 mx-auto mb-4" />
        <p className="text-espresso/70 mb-6">{t("emptyCart")}</p>
        <Link href="/boutique" className="btn-primary inline-block">{t("continueShopping")}</Link>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-14 grid lg:grid-cols-[1.4fr_1fr] gap-12">
      <div>
        <h1 className="font-serif text-3xl text-espresso mb-8">{t("title")}</h1>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
          <div>
            <label className="text-sm font-medium text-espresso">{t("fullName")}</label>
            <input {...register("customerName")} autoComplete="name" className={input} placeholder={t("fullNamePlaceholder")} />
            {errors.customerName && <p className="text-xs text-red-600 mt-1">{errors.customerName.message}</p>}
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-espresso">{t("phone")}</label>
              <input
                {...register("customerPhone")}
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                dir="ltr"
                className={input}
                placeholder="0551234567"
              />
              {errors.customerPhone && <p className="text-xs text-red-600 mt-1">{errors.customerPhone.message}</p>}
            </div>
            <div>
              <label className="text-sm font-medium text-espresso">{t("email")}</label>
              <input
                {...register("customerEmail")}
                type="email"
                autoComplete="email"
                dir="ltr"
                className={input}
                placeholder="vous@exemple.com"
              />
              {errors.customerEmail && <p className="text-xs text-red-600 mt-1">{errors.customerEmail.message}</p>}
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-espresso">{t("wilaya")}</label>
              <select {...register("wilaya")} className={input}>
                <option value="">{t("chooseWilaya")}</option>
                {wilayas.map((w) => (
                  <option key={w._id} value={w.nom}>
                    {String(w.numero).padStart(2, "0")} - {w.nom}
                  </option>
                ))}
              </select>
              {errors.wilaya && <p className="text-xs text-red-600 mt-1">{errors.wilaya.message}</p>}
            </div>
            <div>
              <label className="text-sm font-medium text-espresso">
                {t("commune")} {deliveryType === "agence" && <span className="text-espresso/50">({t("optional")})</span>}
              </label>
              <input {...register("commune")} className={input} placeholder={t("communePlaceholder")} />
              {errors.commune && <p className="text-xs text-red-600 mt-1">{errors.commune.message}</p>}
            </div>
          </div>

          <div>
            <label className="text-sm font-medium text-espresso">{t("delivery")}</label>
            <div className="mt-2 grid sm:grid-cols-2 gap-3 text-sm">
              {(["domicile", "agence"] as const).map((type) => {
                const price = selectedWilaya ? (type === "agence" ? selectedWilaya.prixAgence : selectedWilaya.prixDomicile) : null;
                return (
                  <label
                    key={type}
                    className={`flex items-center justify-between gap-2 rounded-md border px-3 py-2.5 cursor-pointer ${
                      deliveryType === type ? "border-gold bg-gold/5" : "border-gold/30"
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <input type="radio" value={type} {...register("deliveryType")} />
                      {type === "agence" ? t("deliveryAgency") : t("deliveryHome")}
                    </span>
                    {price !== null && (
                      <span className="text-espresso/70">{isFree ? t("free") : formatPrice(price)}</span>
                    )}
                  </label>
                );
              })}
            </div>
            {isFree && (
              <p className="text-xs text-gold-dark font-medium mt-2">
                {t("freeShippingApplied", { threshold: formatPrice(freeShippingThreshold) })}
              </p>
            )}
            {!isFree && freeShippingThreshold > 0 && (
              <p className="text-xs text-espresso/50 mt-2">
                {t("freeShippingHint", {
                  threshold: formatPrice(freeShippingThreshold),
                  remaining: formatPrice(freeShippingThreshold - subtotal),
                })}
              </p>
            )}
          </div>

          {deliveryType === "agence" ? (
            <p className="text-sm text-espresso/60 bg-white border border-gold/20 rounded-md px-3 py-2">{t("agenceHint")}</p>
          ) : (
            <div>
              <label className="text-sm font-medium text-espresso">{t("address")}</label>
              <textarea {...register("address")} rows={2} className={input} placeholder={t("addressPlaceholder")} />
              {errors.address && <p className="text-xs text-red-600 mt-1">{errors.address.message}</p>}
            </div>
          )}

          <div>
            <label className="text-sm font-medium text-espresso">{t("note")}</label>
            <textarea {...register("note")} rows={2} className={input} placeholder={t("notePlaceholder")} />
          </div>

          <div className="text-sm bg-white border border-gold/20 rounded-md px-3 py-2 text-espresso/70">{t("cod")}</div>

          {submitError && (
            <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-md px-3 py-2">{submitError}</p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="btn-primary w-full flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
            {t("confirm")}
          </button>
        </form>
      </div>

      <aside className="bg-white border border-gold/20 rounded-xl p-6 h-fit lg:sticky lg:top-24">
        <h2 className="font-serif text-xl text-espresso mb-4">{t("summary")}</h2>
        <div className="space-y-4">
          {lines.map((line) => (
            <div key={`${line.productId}:${line.variantSku}`} className="flex items-center gap-3">
              <div className="relative w-16 h-16 rounded-lg overflow-hidden bg-gold/5 shrink-0">
                {line.image ? (
                  <Image src={line.image} alt={line.name} fill sizes="64px" className="object-cover" />
                ) : (
                  <div className="absolute inset-0 flex items-center justify-center text-gold/40">
                    <BeeIcon className="w-6 h-6" />
                  </div>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm text-espresso/80 truncate">{line.name}</div>
                {line.variantLabel && <div className="text-xs text-espresso/50">{line.variantLabel}</div>}
                {isDirect ? (
                  <div className="flex items-center gap-2 mt-1 text-sm">
                    <button
                      type="button"
                      onClick={() => setDirectQuantity(line.quantity - 1)}
                      disabled={line.quantity <= 1}
                      aria-label="-"
                      className="w-6 h-6 border border-gold/30 rounded text-xs disabled:opacity-30"
                    >
                      −
                    </button>
                    <span>{line.quantity}</span>
                    <button
                      type="button"
                      onClick={() => setDirectQuantity(line.quantity + 1)}
                      disabled={line.quantity >= line.stock}
                      aria-label="+"
                      className="w-6 h-6 border border-gold/30 rounded text-xs disabled:opacity-30"
                    >
                      +
                    </button>
                  </div>
                ) : (
                  <div className="text-xs text-espresso/50">× {line.quantity}</div>
                )}
              </div>
              <div className="text-sm text-espresso/80 whitespace-nowrap">{formatPrice(line.unitPrice * line.quantity)}</div>
            </div>
          ))}
        </div>
        {!isDirect && (
          <Link href="/panier" className="inline-block text-xs text-espresso/60 underline mt-3 hover:text-gold-dark">
            {t("editCart")}
          </Link>
        )}
        <div className="space-y-2 text-sm border-t border-gold/10 pt-4 mt-4">
          <div className="flex justify-between text-espresso/70">
            <span>{t("subtotal")}</span>
            <span>{formatPrice(subtotal)}</span>
          </div>
          <div className="flex justify-between text-espresso/70">
            <span>{t("shipping")}</span>
            <span>{selectedWilaya ? (shippingFee === 0 ? t("free") : formatPrice(shippingFee)) : "—"}</span>
          </div>
          <div className="flex justify-between font-medium text-espresso text-base border-t border-gold/10 pt-3 mt-2">
            <span>{t("total")}</span>
            <span>{formatPrice(total)}</span>
          </div>
        </div>
      </aside>
    </div>
  );
}
