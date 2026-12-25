/** A drop of honey flies from the button to the jar in the header. */
export function pourInto(from: HTMLElement | null) {
  const jar = document.getElementById("cart-jar");
  if (!from || !jar || !from.animate || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const a = from.getBoundingClientRect();
  const b = jar.getBoundingClientRect();
  const drop = document.createElement("span");
  drop.setAttribute("aria-hidden", "true");
  drop.style.cssText = `position:fixed;z-index:60;left:${a.left + a.width / 2 - 11}px;top:${a.top + a.height / 2 - 11}px;width:22px;height:22px;border-radius:50% 50% 50% 0;background:#E8890C;pointer-events:none`;
  document.body.append(drop);
  const dx = b.left + b.width / 2 - (a.left + a.width / 2);
  const dy = b.top + b.height / 2 - (a.top + a.height / 2);
  drop
    .animate(
      [
        { transform: "translate(0,0) rotate(135deg) scale(1)" },
        { transform: `translate(${dx * 0.45}px, ${Math.min(dy * 0.8, -40)}px) rotate(110deg) scale(1.25)`, offset: 0.45 },
        { transform: `translate(${dx}px, ${dy}px) rotate(-45deg) scale(.55)` },
      ],
      { duration: 620, easing: "cubic-bezier(.5,0,.3,1)" }
    )
    .finished.finally(() => {
      drop.remove();
      jar.animate([{ transform: "scale(1)" }, { transform: "scale(1.18)" }, { transform: "scale(1)" }], { duration: 320, easing: "ease-out" });
    });
}
