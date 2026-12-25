"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/routing";
import { useCart } from "@/context/CartContext";
import { JarIcon } from "./JarIcon";
import { LocaleSwitcher } from "./LocaleSwitcher";

export function Header() {
  const t = useTranslations("Nav");
  const pathname = usePathname();
  const { lines, hydrated } = useCart();
  const count = hydrated ? lines.reduce((sum, l) => sum + l.quantity, 0) : 0;
  const [solid, setSolid] = useState(false);
  const menu = useRef<HTMLDialogElement>(null);

  // White behind the menu once the coloured top of the page has gone by.
  useEffect(() => {
    const on = () => setSolid(window.scrollY > 24);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  useEffect(() => menu.current?.close(), [pathname]);

  const nav = [
    { label: t("shop"), href: "/boutique" },
    { label: t("delivery"), href: "/livraison" },
    { label: t("blog"), href: "/blog" },
    { label: t("about"), href: "/a-propos" },
    { label: t("contact"), href: "/contact" },
  ];

  return (
    <header data-solid={solid || undefined} className={`sticky top-0 z-40 -mb-[72px] h-[72px] transition-colors duration-200 ${solid ? "bg-white shadow-[0_1px_0_rgb(43_21_5/0.12)]" : ""}`}>
      <div className="mx-auto flex h-full max-w-[1440px] items-center justify-between gap-2 px-5 lg:px-12">
        <Link href="/" className="whitespace-nowrap font-display text-[2rem] leading-none" lang="fr">
          Miel d&apos;Or
        </Link>

        <nav aria-label={t("menu")} className="hidden items-center gap-1 lg:flex">
          {nav.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              aria-current={pathname.startsWith(n.href) ? "page" : undefined}
              className="rounded-full px-4 py-2.5 text-base font-medium hover:bg-ink/10 aria-[current=page]:bg-ink aria-[current=page]:text-milk"
            >
              {n.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-1">
          <LocaleSwitcher />
          <Link
            id="cart-jar"
            href="/panier"
            aria-label={count > 0 ? t("cartCount", { count }) : t("cart")}
            className="relative grid h-12 w-12 place-items-center rounded-full hover:bg-ink/10"
          >
            <JarIcon level={count === 0 ? 0 : Math.min(1, 0.3 + count * 0.12)} className="h-8 w-8" />
            {count > 0 && (
              <span className="badge absolute end-0 top-0 grid h-[22px] min-w-[22px] place-items-center rounded-full bg-ink px-1 text-xs font-semibold text-milk">{count}</span>
            )}
          </Link>
          <button type="button" className="grid h-12 w-12 place-items-center rounded-full hover:bg-ink/10 lg:hidden" aria-label={t("menu")} onClick={() => menu.current?.showModal()}>
            <svg viewBox="0 0 28 28" width="28" height="28" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true">
              <path d="M4 10h20M4 18h20" />
            </svg>
          </button>
        </div>
      </div>

      <dialog ref={menu} className="menu bg-honey text-ink">
        <div className="flex h-[72px] items-center justify-between px-5">
          <span className="font-display text-[2rem] leading-none" lang="fr">Miel d&apos;Or</span>
          <button type="button" className="grid h-12 w-12 place-items-center rounded-full hover:bg-ink/10" aria-label={t("close")} onClick={() => menu.current?.close()}>
            <svg viewBox="0 0 28 28" width="28" height="28" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true">
              <path d="M6 6l16 16M22 6L6 22" />
            </svg>
          </button>
        </div>
        <nav className="flex flex-col px-5 pt-6">
          {[{ label: t("home"), href: "/" }, ...nav].map((n) => (
            <Link key={n.href} href={n.href} onClick={() => menu.current?.close()} className="display py-2.5 text-[2.9rem]">
              {n.label}
            </Link>
          ))}
        </nav>
      </dialog>
    </header>
  );
}
