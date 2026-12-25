"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/routing";
import { HONEYS, type HoneyKey } from "@/lib/honeys";
import { HoneyScene } from "./HoneyScene";
import { Drip } from "./Drip";
import { Price } from "./Price";

export interface HeroSlide {
  key: HoneyKey;
  slug: string;
  name: string;
  price: number;
}

/* How much of the old colour is covered at each moment of the change: a slow
   start, a rush, then a long soft landing, like honey leaving the spoon. */
const COVER: [number, number][] = [
  [0, 0], [0.031, 0.006], [0.134, 0.012], [0.206, 0.023], [0.278, 0.047], [0.34, 0.07], [0.412, 0.105], [0.485, 0.158],
  [0.546, 0.246], [0.583, 0.55], [0.62, 0.825], [0.69, 0.9], [0.79, 0.94], [0.85, 0.956], [0.93, 0.975], [1, 1],
];
function cover(t: number): number {
  for (let i = 1; i < COVER.length; i++) {
    if (t <= COVER[i][0]) {
      const [t0, c0] = COVER[i - 1];
      const [t1, c1] = COVER[i];
      const k = (t - t0) / (t1 - t0);
      return c0 + (c1 - c0) * k * k * (3 - 2 * k);
    }
  }
  return 1;
}
const DURATION = 970;
const STEPS = 48;
/* The nearer a layer is, the further it travels. */
const TRAVEL: Record<string, number> = { word: 0.4, shadow: 0.15, jar: 0.15, plants: 0.55, corner: 0.75 };
const AUTOPLAY = 5200;

export function Hero({ slides }: { slides: HeroSlide[] }) {
  const t = useTranslations("Hero");
  const locale = useLocale();
  const rtl = locale === "ar";
  const [active, setActive] = useState(0);
  const [ready, setReady] = useState(false); // the page has finished loading
  const [filled, setFilled] = useState([0]); // slides whose pictures are loaded: the current one and its neighbours
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLSpanElement>(null);
  const tabs = useRef<HTMLDivElement>(null);
  const shown = useRef(0);
  const busy = useRef(false);
  const touched = useRef(false);

  useEffect(() => {
    const start = () => setReady(true);
    const idle = () => ("requestIdleCallback" in window ? window.requestIdleCallback(start, { timeout: 2500 }) : setTimeout(start, 600));
    if (document.readyState === "complete") idle();
    else window.addEventListener("load", idle, { once: true });
    return () => window.removeEventListener("load", idle);
  }, []);

  useEffect(() => {
    if (!ready) return;
    const n = slides.length;
    setFilled((f) => Array.from(new Set([...f, active, (active + 1) % n, (active - 1 + n) % n])));
  }, [ready, active, slides.length]);

  const go = useCallback(
    async (target: number, dir: 1 | -1) => {
      if (busy.current || target === shown.current || !stage.current) return;
      const els = stage.current.querySelectorAll<HTMLElement>(".slide");
      const from = els[shown.current];
      const to = els[target];
      if (!from || !to) return;
      busy.current = true;
      flushSync(() => {
        setActive(target);
        setFilled((f) => (f.includes(target) ? f : [...f, target]));
      });

      const swap = () => {
        to.style.cssText = "z-index:2;visibility:visible";
        from.style.cssText = "visibility:hidden";
        shown.current = target;
        busy.current = false;
      };
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !from.animate) return swap();

      // Never uncover a jar that is still loading (but do not wait for ever).
      const img = to.querySelector<HTMLImageElement>(".jar");
      await Promise.race([img?.decode().catch(() => {}), new Promise((r) => setTimeout(r, 700))]);

      from.classList.remove("arrive");
      to.style.cssText = "z-index:1;visibility:visible";
      from.style.cssText = "z-index:2;visibility:visible";
      const w = stage.current.clientWidth;
      const side = dir * (rtl ? -1 : 1); // 1: the new colour comes from the right
      const wipe: Keyframe[] = [];
      const drift: Keyframe[] = [];
      for (let i = 0; i <= STEPS; i++) {
        const c = cover(i / STEPS);
        const p = `${(c * 100).toFixed(2)}%`;
        wipe.push({ clipPath: side > 0 ? `inset(0 ${p} 0 0)` : `inset(0 0 0 ${p})` });
        drift.push({ transform: `translateX(${(-side * c * 0.14 * w).toFixed(1)}px)` });
      }
      const running = [from.animate(wipe, { duration: DURATION, fill: "forwards" })];
      from.querySelectorAll<HTMLElement>(".layer").forEach((l) => running.push(l.animate(drift, { duration: DURATION, fill: "forwards" })));
      to.querySelectorAll<HTMLElement>(".layer").forEach((l) => {
        const x = side * (TRAVEL[l.dataset.f ?? ""] ?? 0) * w;
        running.push(
          l.animate([{ transform: `translateX(${x}px)` }, { transform: "none" }], {
            duration: DURATION * 0.44,
            delay: DURATION * 0.5,
            easing: "cubic-bezier(.33,1,.68,1)",
            fill: "backwards",
          })
        );
      });
      await Promise.all(running.map((a) => a.finished.catch(() => {})));
      swap();
      running.forEach((a) => a.cancel());
    },
    [rtl]
  );

  const step = useCallback((dir: 1 | -1) => go((shown.current + dir + slides.length) % slides.length, dir), [go, slides.length]);
  const byHand = (fn: () => void) => () => {
    touched.current = true;
    fn();
  };

  // Changes by itself until the visitor touches it, and only while it is on screen.
  useEffect(() => {
    if (!ready || slides.length < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let visible = true;
    const io = new IntersectionObserver(([e]) => (visible = e.intersectionRatio > 0.55), { threshold: [0, 0.55, 1] });
    if (root.current) io.observe(root.current);
    const id = setInterval(() => {
      if (touched.current) return clearInterval(id);
      if (visible && !document.hidden) step(1);
    }, AUTOPLAY);
    return () => {
      clearInterval(id);
      io.disconnect();
    };
  }, [ready, slides.length, step]);

  // Underline that glides to the current honey.
  const place = useCallback(() => {
    const row = tabs.current;
    const el = row?.querySelectorAll<HTMLElement>("button")[active];
    if (!row || !el || !bar.current) return;
    bar.current.style.transform = `translateX(${el.offsetLeft}px) scaleX(${el.offsetWidth / 100})`;
    if (row.scrollWidth > row.clientWidth) row.scrollTo({ left: el.offsetLeft - (row.clientWidth - el.offsetWidth) / 2, behavior: "smooth" });
  }, [active]);
  useLayoutEffect(place, [place]);
  useEffect(() => {
    document.fonts?.ready.then(place);
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, [place]);

  const drag = useRef<{ x: number; y: number } | null>(null);
  const now = slides[active];

  return (
    <section
      ref={root}
      className="hero relative select-none text-ink"
      style={{ touchAction: "pan-y" }}
      onPointerDown={(e) => {
        touched.current = true;
        drag.current = { x: e.clientX, y: e.clientY };
      }}
      onPointerUp={(e) => {
        const s = drag.current;
        drag.current = null;
        if (!s) return;
        const dx = e.clientX - s.x;
        if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(e.clientY - s.y)) byHand(() => step((dx < 0) !== rtl ? 1 : -1))();
      }}
    >
      <div ref={stage} className="hero-stage" aria-hidden="true">
        {slides.map((s, i) => (
          <div key={s.key} className={i === 0 ? "slide arrive" : "slide"} style={{ visibility: i === 0 ? "visible" : "hidden", zIndex: i === 0 ? 2 : 0 }}>
            <div className="slide-colour" style={{ background: HONEYS[s.key].bg }} />
            {filled.includes(i) && (
              <>
                <Drip colour={HONEYS[s.key].bg} />
                <div className="slide-scene">
                  <HoneyScene honey={HONEYS[s.key]} locale={locale} priority={i === 0} />
                </div>
              </>
            )}
          </div>
        ))}
      </div>

      <div className="absolute inset-x-0 bottom-0 z-10 px-5 pb-6 lg:px-12 lg:pb-8">
        <div className="mx-auto flex max-w-[1344px] flex-col items-center gap-5 text-center lg:flex-row lg:items-end lg:justify-between lg:text-start">
          <h1 className="max-w-[15.5rem] text-xl font-semibold leading-snug lg:max-w-[17rem] lg:text-[1.6rem] lg:leading-[1.25]">{t("title")}</h1>
          <div className="flex w-full max-w-sm flex-col items-center gap-3 lg:w-auto lg:items-end" data-bee="corner">
            <p className="text-base lg:text-lg" aria-live="polite">
              <span className="font-semibold">{now.name}</span>{rtl ? "،" : ","} {t("from")} <Price value={now.price} className="font-semibold" />
            </p>
            <Link href={`/produit/${now.slug}`} className="btn-ink w-full lg:w-auto lg:px-9">
              {t("cta")}
            </Link>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-center gap-1 lg:mt-1 min-[1360px]:pointer-events-none min-[1360px]:absolute min-[1360px]:inset-x-0 min-[1360px]:bottom-9 min-[1360px]:mt-0">
          <button type="button" onClick={byHand(() => step(-1))} aria-label={t("prev")} className="pointer-events-auto grid h-12 w-12 shrink-0 place-items-center rounded-full hover:bg-ink/10">
            <Arrow className="rtl:rotate-180" back />
          </button>
          <div ref={tabs} className="no-bar pointer-events-auto relative flex overflow-x-auto" role="group" aria-label={t("choose")}>
            {slides.map((s, i) => (
              <button
                key={s.key}
                type="button"
                aria-pressed={i === active}
                onClick={byHand(() => go(i, i > shown.current ? 1 : -1))}
                className="min-h-[48px] shrink-0 px-3 text-base font-medium xl:px-4"
              >
                {HONEYS[s.key].word[rtl ? "ar" : "fr"]}
              </button>
            ))}
            <span ref={bar} aria-hidden="true" className="absolute bottom-1.5 left-0 h-[3px] w-[100px] origin-left rounded-full bg-ink transition-transform duration-500 ease-out" />
          </div>
          <button type="button" onClick={byHand(() => step(1))} aria-label={t("next")} className="pointer-events-auto grid h-12 w-12 shrink-0 place-items-center rounded-full hover:bg-ink/10">
            <Arrow className="rtl:rotate-180" />
          </button>
        </div>
      </div>
    </section>
  );
}

function Arrow({ back = false, className = "" }: { back?: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 28 28" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d={back ? "M24 14H4M12 6l-8 8 8 8" : "M4 14h20M16 6l8 8-8 8"} />
    </svg>
  );
}
