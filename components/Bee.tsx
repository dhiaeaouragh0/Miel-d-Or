"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "@/i18n/routing";

/**
 * One bee for the whole page. It flies to the [data-bee] element nearest to the
 * middle of the screen and waits there, never on top of a text:
 *   data-bee="corner"  above the upper corner, at the end of the reading line
 *   data-bee="0.5"     inside, at the end of the line, at that part of the height
 * Its three pictures are views of the same 3D bee: three quarters, then the side.
 */
const FRAMES = 3;

export function Bee() {
  const el = useRef<HTMLDivElement>(null);
  const pathname = usePathname();

  useEffect(() => {
    const bee = el.current;
    if (!bee || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const body = bee.firstElementChild as HTMLElement;
    let raf = 0;
    let last = 0;
    let x = document.documentElement.dir === "rtl" ? -80 : innerWidth + 80;
    let y = innerHeight * 0.3;
    let face = 1;
    let turn = 0; // 0 = looks at us, 1 = seen from the side
    let targets: HTMLElement[] = [];

    function goal(): [number, number] | null {
      let best: DOMRect | null = null;
      let d = Infinity;
      let at = "corner";
      for (const t of targets) {
        const r = t.getBoundingClientRect();
        if (r.width === 0) continue;
        const k = Math.abs(r.top + r.height / 2 - innerHeight * 0.55);
        if (k < d) [d, best, at] = [k, r, t.dataset.bee || "corner"];
      }
      if (!best || d > innerHeight * 1.3) return null;
      const s = bee!.offsetWidth;
      const rtl = document.documentElement.dir === "rtl";
      if (at !== "corner") return [rtl ? best.left + s * 0.8 : best.right - s * 0.8, best.top + best.height * Number(at)];
      // On the upper corner of the button, at the end of the reading line.
      const gx = rtl ? best.left + s * 0.1 : best.right - s * 0.1;
      return [Math.max(s * 0.45, Math.min(innerWidth - s * 0.45, gx)), Math.max(72 + s * 0.5, best.top - s * 0.34)];
    }

    function frame(now: number) {
      const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
      last = now;
      const g = goal();
      if (!g) {
        raf = 0;
        return;
      }
      const k = 1 - Math.exp(-dt * 3.4);
      const vx = (g[0] - x) * k;
      const vy = (g[1] - y) * k;
      x += vx;
      y += vy;
      const speed = Math.hypot(vx, vy) / dt;
      if (Math.abs(vx) / dt > 40) face = vx > 0 ? 1 : -1;
      turn += (Math.min(1, Math.abs(vx) / dt / 260) - turn) * (1 - Math.exp(-dt * 6));
      const f = Math.round(turn * (FRAMES - 1)); // three quarters when it waits, profile when it flies
      body.style.backgroundPositionX = `${(f / (FRAMES - 1)) * 100}%`;
      const tilt = Math.max(-26, Math.min(26, (vy / dt) * 0.035));
      bee!.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scaleX(${face}) rotate(${tilt.toFixed(1)}deg)`;
      raf = speed > 3 || turn > 0.03 ? requestAnimationFrame(frame) : 0;
    }
    const wake = () => {
      if (raf) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };
    const start = () => {
      targets = Array.from(document.querySelectorAll<HTMLElement>("[data-bee]"));
      if (!targets.length) return bee.classList.remove("on");
      bee.classList.add("on");
      wake();
    };
    const id = window.setTimeout(start, 900);
    window.addEventListener("scroll", wake, { passive: true });
    window.addEventListener("resize", wake);
    return () => {
      clearTimeout(id);
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", wake);
      window.removeEventListener("resize", wake);
    };
  }, [pathname]);

  return (
    <div ref={el} className="bee" aria-hidden="true">
      <i />
    </div>
  );
}
